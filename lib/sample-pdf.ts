type Sample = { title: string; region: string };

function ascii(value: string) {
  return value.normalize("NFKD").replace(/[^\x20-\x7E]/g, "?");
}

function pdfText(value: string) {
  return ascii(value).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function textLine(value: string, x: number, y: number, size = 13) {
  return `BT /F1 ${size} Tf ${x} ${y} Td (${pdfText(value)}) Tj ET\n`;
}

function pageContent(lines: Array<[string, number, number, number?]>) {
  return lines.map(([value, x, y, size]) => textLine(value, x, y, size)).join("");
}

/** A small, valid three-page sample PDF. It contains worksheets, not invented advice. */
export function buildSamplePdf(sample: Sample): Uint8Array {
  const title = ascii(sample.title).toUpperCase();
  const pages = [
    pageContent([
      ["VACAYCIOUS", 52, 778, 17],
      [title, 52, 664, 31],
      ["SAMPLE EDITION / TRAVEL PLANNING WORKSHEET", 52, 623, 12],
      ["A starting point for your next journey.", 52, 540, 17],
      [`Region: ${sample.region}`, 52, 495, 12],
      ["This sample is a planning template. Replace it with your final guide", 52, 451, 11],
      ["before making this product available for public purchase.", 52, 433, 11],
      ["Know more. Go well.", 52, 89, 12],
    ]),
    pageContent([
      ["VACAYCIOUS / PLAN YOUR DAYS", 52, 778, 18],
      ["1. What are you most curious about?", 52, 703, 14],
      ["________________________________________________________", 52, 669, 12],
      ["2. What pace feels right?", 52, 599, 14],
      ["________________________________________________________", 52, 565, 12],
      ["3. Which experiences are essential?", 52, 495, 14],
      ["________________________________________________________", 52, 461, 12],
      ["4. What would you happily leave open?", 52, 391, 14],
      ["________________________________________________________", 52, 357, 12],
      ["5. Who are you travelling with?", 52, 287, 14],
      ["________________________________________________________", 52, 253, 12],
      ["SAMPLE EDITION", 52, 68, 10],
    ]),
    pageContent([
      ["VACAYCIOUS / PRACTICAL NOTES", 52, 778, 18],
      ["Budget outline", 52, 711, 15],
      ["Transport: ____________________   Stay: ____________________", 52, 665, 12],
      ["Food: ________________________   Activities: _______________", 52, 624, 12],
      ["Buffer: ______________________   Total: ____________________", 52, 583, 12],
      ["Before you go", 52, 497, 15],
      ["[ ] Check travel documents and entry requirements", 52, 451, 12],
      ["[ ] Confirm bookings and local transport", 52, 413, 12],
      ["[ ] Save important contacts and offline copies", 52, 375, 12],
      ["[ ] Check current conditions close to departure", 52, 337, 12],
      ["Notes", 52, 250, 15],
      ["________________________________________________________", 52, 210, 12],
      ["________________________________________________________", 52, 177, 12],
      ["SAMPLE EDITION", 52, 68, 10],
    ]),
  ];

  const objects: string[] = [];
  objects.push("<< /Type /Catalog /Pages 2 0 R >>");
  objects.push("<< /Type /Pages /Kids [3 0 R 5 0 R 7 0 R] /Count 3 >>");
  for (let i = 0; i < pages.length; i++) {
    const contentObject = 4 + i * 2;
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 9 0 R >> >> /Contents ${contentObject} 0 R >>`);
    objects.push(`<< /Length ${pages[i].length} >>\nstream\n${pages[i]}endstream`);
  }
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");

  let document = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((body, index) => {
    offsets.push(document.length);
    document += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefAt = document.length;
  document += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    document += `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  document += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`;
  return new TextEncoder().encode(document);
}
