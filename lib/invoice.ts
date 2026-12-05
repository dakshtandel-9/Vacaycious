import { buildPdf, INK, LINE, MUTED, type PdfItem } from "./pdf";
import { formatRupees, priceOf, type Product } from "./catalog";

export type InvoiceOrder = { order: string; name: string; email: string; method: string; items: Product[]; issued: Date };

function text(value: string, x: number, y: number, size = 11, bold = false, color = INK): PdfItem {
  return { kind: "text", value, x, y, size, bold, color };
}

export function buildInvoicePdf({ order, name, email, method, items, issued }: InvoiceOrder): string {
  const total = items.reduce((sum, item) => sum + priceOf(item), 0);
  const date = issued.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  const page: PdfItem[] = [
    { kind: "box", x: 0, y: 762, w: 595, h: 80, color: INK },
    text("VACAYCIOUS", 52, 803, 20, true, [1, 1, 1]),
    text("Know more. Go well.", 52, 784, 10, false, [0.85, 0.8, 0.86]),
    text("INVOICE", 455, 797, 16, true, [1, 1, 1]),
    text("Invoice number", 52, 712, 9, false, MUTED), text(order, 52, 696, 12, true),
    text("Date", 230, 712, 9, false, MUTED), text(date, 230, 696, 12, true),
    text("Paid with", 390, 712, 9, false, MUTED), text(method, 390, 696, 12, true),
    text("Billed to", 52, 650, 9, false, MUTED), text(name || "Customer", 52, 634, 12, true), text(email, 52, 618, 11),
    text("ITEM", 52, 560, 9, true, MUTED), text("QTY", 400, 560, 9, true, MUTED), text("AMOUNT", 470, 560, 9, true, MUTED),
    { kind: "rule", x1: 52, x2: 543, y: 548 },
  ];
  let y = 522;
  for (const item of items) {
    page.push(text(item.title, 52, y, 12, true), text(item.coaching ? "Private video session" : item.sample ? "Digital PDF - sample edition" : "Digital PDF guide", 52, y - 16, 9, false, MUTED), text("1", 400, y), text(formatRupees(priceOf(item)), 470, y));
    page.push({ kind: "rule", x1: 52, x2: 543, y: y - 32 });
    y -= 56;
  }
  page.push(
    text("Total paid", 330, y - 4, 13, true), text(formatRupees(total), 470, y - 4, 13, true),
    { kind: "rule", x1: 330, x2: 543, y: y - 18, color: INK },
    text("Test payment - this order was placed in test mode and no money was charged.", 52, 120, 9, false, MUTED),
    { kind: "rule", x1: 52, x2: 543, y: 96, color: LINE },
    text("Vacaycious - digital travel guides and thoughtful journeys.", 52, 76, 9, false, MUTED),
  );
  return buildPdf([page], `Vacaycious invoice ${order}`);
}
