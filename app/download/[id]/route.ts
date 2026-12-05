import { listProducts } from "../../../lib/catalog-store";
import { pdfResponse } from "../../../lib/pdf";
import { buildSamplePdf } from "../../../lib/sample-pdf";

// Not gated yet: anyone with the link can download. Check a verified Razorpay order here once payments are live.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = (await listProducts()).find((item) => item.id === id);
  if (!product) return new Response("Guide not found.", { status: 404 });
  if (product.pdf) return Response.redirect(new URL(product.pdf, request.url), 302);
  return pdfResponse(buildSamplePdf(product), `${product.slug}.pdf`);
}
