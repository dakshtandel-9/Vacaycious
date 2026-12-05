import "server-only";
import { unstable_cache } from "next/cache";
import { COACHING, listProducts as seedProducts, type Product } from "./catalog";
import { productSchema } from "./catalog-schema";
import { sharedGuideSchema } from "./guide-content";
import { defaultSharedGuideContent } from "./shared-guide-content";
import { adminDb, adminReady } from "./firebase-admin";

export const CATALOG_TAG = "guide-catalog";
export const SHARED_TAG = "shared-guide-content";
/** Built-in guides live in code, so deleting one is recorded here; otherwise the code copy would come back. */
export const REMOVED_PRODUCTS_DOC = "removedProducts";
// Defaults keep the existing pages intact until their first admin save. Reads fail visibly if a
// configured database goes offline; checkout must never silently charge a stale fallback price.
export const loadCatalog = unstable_cache(async (): Promise<Product[]> => {
  if (!adminReady) return seedProducts();
  const [snapshot, removed] = await Promise.all([adminDb().collection("catalogProducts").get(), adminDb().collection("siteContent").doc(REMOVED_PRODUCTS_DOC).get()]);
  const removedIds = new Set<string>(removed.data()?.ids || []);
  const products = new Map(seedProducts().filter((product) => !removedIds.has(product.id)).map((product) => [product.id, product]));
  for (const doc of snapshot.docs) {
    const parsed = productSchema.safeParse(doc.data());
    if (!parsed.success || parsed.data.id !== doc.id) throw new Error(`Invalid catalog record: ${doc.id}`);
    products.set(doc.id, parsed.data);
  }
  return [...products.values()];
}, ["catalog-v1"], { tags: [CATALOG_TAG], revalidate: 60 });

export async function listProducts() { return (await loadCatalog()).filter((product) => product.published !== false); }
export async function listOrderable() { return [...await listProducts(), COACHING]; }
export async function getProductBySlug(slug: string) { return (await listProducts()).find((product) => product.slug === slug) || null; }
export const loadSharedGuideContent = unstable_cache(async () => {
  if (!adminReady) return defaultSharedGuideContent;
  const doc = await adminDb().collection("siteContent").doc("guideShared").get();
  return doc.exists ? sharedGuideSchema.parse(doc.data()) : defaultSharedGuideContent;
}, ["guide-shared-v1"], { tags: [SHARED_TAG], revalidate: 60 });
