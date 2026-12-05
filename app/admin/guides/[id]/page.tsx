import { notFound } from "next/navigation";
import { GuideEditor } from "../../../../components/admin/guide-editor";
import { getAdmin } from "../../../../lib/admin-auth";
import { loadCatalog, loadSharedGuideContent } from "../../../../lib/catalog-store";
import { offerOf, regularPriceOf } from "../../../../lib/catalog";
import { productSchema } from "../../../../lib/catalog-schema";
import { guidePage } from "../../../../lib/guide-content";
import { adminDb } from "../../../../lib/firebase-admin";

export const metadata = { title: "Edit product" };
export default async function EditGuide({ params }: { params: Promise<{ id: string }> }) {
  if (!(await getAdmin())) return null;
  const { id } = await params;
  const product = (await loadCatalog()).find((item) => item.id === id);
  if (!product) notFound();
  const doc = await adminDb().collection("catalogProducts").doc(id).get();
  const source = doc.exists ? productSchema.parse(doc.data()) : product;
  const initial = productSchema.parse({ ...source, kind: source.kind || "guide", published: source.published !== false, pricePaise: regularPriceOf(source), offer: offerOf(source), page: guidePage(source) });
  return <GuideEditor key={id} initial={initial} revision={doc.data()?.revision || 0} shared={await loadSharedGuideContent()} />;
}
