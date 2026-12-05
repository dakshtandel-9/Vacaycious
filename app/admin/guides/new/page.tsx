import { randomUUID } from "node:crypto";
import { GuideEditor } from "../../../../components/admin/guide-editor";
import { getAdmin } from "../../../../lib/admin-auth";
import { loadSharedGuideContent } from "../../../../lib/catalog-store";
import { defaultGuidePage } from "../../../../lib/guide-content";
import type { EditableProduct } from "../../../../lib/catalog-schema";

export const metadata = { title: "Create product" };
export default async function NewGuide() {
  if (!(await getAdmin())) return null;
  const product = { id: `guide-${randomUUID()}`, slug: "new-travel-guide", title: "New Travel Guide", subtitle: "", description: "", region: "Destination", image: "/assets/bali.jpg", mockup: "", sample: true, published: false, kind: "guide" as const, pricePaise: 39900, offer: null, pdf: "" };
  const initial: EditableProduct = { ...product, page: defaultGuidePage(product) };
  return <GuideEditor initial={initial} revision={0} shared={await loadSharedGuideContent()} isNew />;
}
