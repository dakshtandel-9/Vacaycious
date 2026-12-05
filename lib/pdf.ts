// A small PDF writer for generated documents (sample guides, invoices). It only uses the
// built-in Helvetica fonts, so all text is reduced to printable ASCII before it is written.

type Rgb = [number, number, number];
export type PdfItem =
  | { kind: "text"; value: string; x: number; y: number; size?: number; bold?: boolean; color?: Rgb }
  | { kind: "rule"; x1: number; x2: number; y: number; color?: Rgb }
  | { kind: "box"; x: number; y: number; w: number; h: number; color: Rgb };

export const INK: Rgb = [0.239, 0.161, 0.255];
export const MUTED: Rgb = [0.47, 0.44, 0.48];
export const LINE: Rgb = [0.88, 0.85, 0.87];

export function ascii(value: string) {
  return value.replace(/₹/g, "Rs. ").normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^\x20-\x7E]/g, "?");
}

function pdfText(value: string) {
  return ascii(value).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function rgb([r, g, b]: Rgb) {
  return `${r} ${g} ${b}`;
}

function draw(item: PdfItem) {
  if (item.kind === "rule") return `q ${rgb(item.color ?? LINE)} RG 0.8 w ${item.x1} ${item.y} m ${item.x2} ${item.y} l S Q\n`;
  if (item.kind === "box") return `q ${rgb(item.color)} rg ${item.x} ${item.y} ${item.w} ${item.h} re f Q\n`;
  return `q ${rgb(item.color ?? INK)} rg BT /${item.bold ? "F2" : "F1"} ${item.size ?? 12} Tf ${item.x} ${item.y} Td (${pdfText(item.value)}) Tj ET Q\n`;
}

/** Builds an A4 PDF. The result is pure ASCII, so it can be sent as a string body. */
export function buildPdf(pages: PdfItem[][], title: string): string {
  const objects: string[] = [];
  objects.push("<< /Type /Catalog /Pages 2 0 R >>");
  objects.push(`<< /Type /Pages /Kids [${pages.map((_, i) => `${5 + i * 2} 0 R`).join(" ")}] /Count ${pages.length} >>`);
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  for (const page of pages) {
    const content = page.map(draw).join("");
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${objects.length + 2} 0 R >>`);
    objects.push(`<< /Length ${content.length} >>\nstream\n${content}endstream`);
  }
  objects.push(`<< /Title (${pdfText(title)}) /Producer (Vacaycious) >>`);

  let document = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, index) => {
    offsets.push(document.length);
    document += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefAt = document.length;
  document += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((offset) => { document += `${String(offset).padStart(10, "0")} 00000 n \n`; });
  document += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info ${objects.length} 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`;
  return document;
}

export function pdfResponse(body: string, filename: string) {
  return new Response(body, { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${filename}"`, "Cache-Control": "private, no-store" } });
}
