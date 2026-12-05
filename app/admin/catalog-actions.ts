"use server";

import { revalidatePath, updateTag } from "next/cache";
import { FieldValue } from "firebase-admin/firestore";
import { getAdmin } from "../../lib/admin-auth";
import { listProducts as seedProducts } from "../../lib/catalog";
import { productSchema } from "../../lib/catalog-schema";
import { CATALOG_TAG, REMOVED_PRODUCTS_DOC, SHARED_TAG } from "../../lib/catalog-store";
import { sharedGuideSchema } from "../../lib/guide-content";
import { adminDb } from "../../lib/firebase-admin";
import { mediaKeysIn, readR2Config } from "../../lib/r2-config";
import { createR2Storage } from "../../lib/r2-storage";

type Result = { ok: true; revision: number } | { ok: false; error: string };
const expired = { ok: false as const, error: "Your admin session has expired. Sign in again before saving." };

export async function saveCatalogProduct(input: unknown, expectedRevision: number): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return expired;
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) { const issue = parsed.error.issues[0]; return { ok: false, error: `${issue.path.join(" → ")}: ${issue.message}` }; }
  const product = parsed.data;
  if (product.id === "coaching-1v1") return { ok: false, error: "Coaching is managed separately." };
  const revision = Date.now();
  try {
    await adminDb().runTransaction(async (tx) => {
      const removedRef = adminDb().collection("siteContent").doc(REMOVED_PRODUCTS_DOC);
      const [snapshot, removed] = await Promise.all([tx.get(adminDb().collection("catalogProducts")), tx.get(removedRef)]);
      const existing = snapshot.docs.find((doc) => doc.id === product.id);
      if ((existing?.data().revision || 0) !== expectedRevision) throw new Error("This product was changed in another window. Reload before saving to avoid overwriting those changes.");
      const removedIds = new Set<string>(removed.data()?.ids || []);
      const catalog = new Map(seedProducts().filter((item) => !removedIds.has(item.id)).map((item) => [item.id, item]));
      for (const doc of snapshot.docs) catalog.set(doc.id, doc.data() as typeof product);
      if ([...catalog.values()].some((item) => item.id !== product.id && item.slug === product.slug)) throw new Error("That page URL is already used by another product. Choose a different slug.");
      tx.set(adminDb().collection("catalogProducts").doc(product.id), { ...product, revision, updatedBy: admin.email });
      // Saving a product under a deleted built-in ID brings that product back.
      if (removedIds.has(product.id)) tx.update(removedRef, { ids: FieldValue.arrayRemove(product.id) });
    });
  } catch (error) {
    console.error("Catalog save failed", error);
    return { ok: false, error: error instanceof Error && /another window|already used/.test(error.message) ? error.message : "Could not save the product. Your edits are still here; try again." };
  }
  updateTag(CATALOG_TAG);
  revalidatePath("/", "layout");
  return { ok: true, revision };
}

export async function saveSharedGuideContent(input: unknown, expectedRevision: number): Promise<Result> {
  const admin = await getAdmin();
  if (!admin) return expired;
  const parsed = sharedGuideSchema.safeParse(input);
  if (!parsed.success) { const issue = parsed.error.issues[0]; return { ok: false, error: `${issue.path.join(" → ")}: ${issue.message}` }; }
  for (const items of [parsed.data.videos.items, parsed.data.reviews.items]) {
    if (new Set(items.map((item) => item.id)).size !== items.length) return { ok: false, error: "Each video and review must have a unique ID." };
  }
  const revision = Date.now();
  try {
    const ref = adminDb().collection("siteContent").doc("guideShared");
    await adminDb().runTransaction(async (tx) => {
      const doc = await tx.get(ref);
      if ((doc.data()?.revision || 0) !== expectedRevision) throw new Error("Shared content was changed in another window. Reload before saving.");
      tx.set(ref, { ...parsed.data, revision, updatedBy: admin.email });
    });
  } catch (error) {
    console.error("Shared guide content save failed", error);
    return { ok: false, error: error instanceof Error && /another window/.test(error.message) ? error.message : "Could not save shared content. Your edits are still here; try again." };
  }
  updateTag(SHARED_TAG);
  revalidatePath("/guides", "layout");
  return { ok: true, revision };
}

type DeleteResult = { ok: true; filesRemoved: number; filesLeft: number } | { ok: false; error: string };

/**
 * Permanently deletes a product: its database record, and every file it uploaded to R2 that no other product
 * or shared content still uses. Orders stay, because they are the purchase and revenue history.
 */
export async function deleteCatalogProduct(id: unknown): Promise<DeleteResult> {
  const admin = await getAdmin();
  if (!admin) return expired;
  if (typeof id !== "string" || !/^[A-Za-z0-9-]{1,60}$/.test(id) || id === "coaching-1v1") return { ok: false, error: "This product can't be deleted here." };
  const r2 = readR2Config(process.env);
  const mediaConfig = { publicUrl: r2.ready ? r2.config.publicUrl : "" };
  const builtIn = seedProducts().some((item) => item.id === id);
  let keys: string[] = [];
  try {
    await adminDb().runTransaction(async (tx) => {
      const db = adminDb();
      const removedRef = db.collection("siteContent").doc(REMOVED_PRODUCTS_DOC);
      const [products, content] = await Promise.all([tx.get(db.collection("catalogProducts")), tx.get(db.collection("siteContent"))]);
      const record = products.docs.find((doc) => doc.id === id);
      const alreadyRemoved = (content.docs.find((doc) => doc.id === REMOVED_PRODUCTS_DOC)?.data().ids || []).includes(id);
      if (!record && (!builtIn || alreadyRemoved)) throw new Error("This product no longer exists. Reload the page.");
      // A file stays in R2 while anything else still points at it.
      const stillUsed = new Set<string>();
      for (const doc of products.docs) if (doc.id !== id) mediaKeysIn(doc.data(), mediaConfig, stillUsed);
      for (const doc of content.docs) mediaKeysIn(doc.data(), mediaConfig, stillUsed);
      keys = [...mediaKeysIn(record?.data(), mediaConfig)].filter((key) => !stillUsed.has(key));
      if (record) tx.delete(record.ref);
      if (builtIn) tx.set(removedRef, { ids: FieldValue.arrayUnion(id), updatedBy: admin.email }, { merge: true });
    });
  } catch (error) {
    console.error("Catalog delete failed", error);
    return { ok: false, error: error instanceof Error && /no longer exists/.test(error.message) ? error.message : "Could not delete the product. Nothing was removed; try again." };
  }
  updateTag(CATALOG_TAG);
  revalidatePath("/", "layout");
  let filesRemoved = 0;
  if (keys.length && r2.ready) {
    const storage = createR2Storage(r2.config);
    const results = await Promise.allSettled(keys.map((key) => storage.remove(key)));
    filesRemoved = results.filter((result) => result.status === "fulfilled").length;
    const failed = keys.filter((_, index) => results[index].status === "rejected");
    if (failed.length) console.error("R2 cleanup failed after deleting product", id, failed);
  } else if (keys.length) console.error("R2 is not configured, so these files were left after deleting product", id, keys);
  return { ok: true, filesRemoved, filesLeft: keys.length - filesRemoved };
}
