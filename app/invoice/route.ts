import { listOrderable } from "../../lib/catalog-store";
import { buildInvoicePdf } from "../../lib/invoice";
import { pdfResponse } from "../../lib/pdf";

const METHOD_LABELS: Record<string, string> = { upi: "UPI", card: "Card", netbanking: "Net banking" };

// Built from the success-page query for the dummy checkout. Load the stored order instead once Razorpay is connected.
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const order = (params.get("order") || "").replace(/[^A-Za-z0-9-]/g, "").slice(0, 40);
  const ids = (params.get("items") || "").split(",");
  const items = (await listOrderable()).filter((item) => ids.includes(item.id));
  if (!order || !items.length) return new Response("Order not found.", { status: 404 });
  const pdf = buildInvoicePdf({ order, items, name: (params.get("name") || "").slice(0, 100), email: (params.get("email") || "").slice(0, 254), method: METHOD_LABELS[params.get("method") || ""] || "Online payment", issued: new Date() });
  return pdfResponse(pdf, `Vacaycious-invoice-${order}.pdf`);
}
