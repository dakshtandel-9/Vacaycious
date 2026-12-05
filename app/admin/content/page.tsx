import { SharedGuideEditor } from "../../../components/admin/guide-editor";
import { getAdmin } from "../../../lib/admin-auth";
import { adminDb } from "../../../lib/firebase-admin";
import { sharedGuideSchema } from "../../../lib/guide-content";
import { defaultSharedGuideContent } from "../../../lib/shared-guide-content";

export const metadata = { title: "Shared product content" };
export default async function SharedContent() {
  if (!(await getAdmin())) return null;
  const doc = await adminDb().collection("siteContent").doc("guideShared").get();
  return <SharedGuideEditor initial={doc.exists ? sharedGuideSchema.parse(doc.data()) : defaultSharedGuideContent} revision={doc.data()?.revision || 0} />;
}
