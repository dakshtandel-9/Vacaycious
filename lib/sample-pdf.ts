import { buildPdf, MUTED, type PdfItem } from "./pdf";
import type { Product } from "./catalog";

function lines(rows: Array<[string, number, number?, boolean?]>): PdfItem[] {
  return rows.map(([value, y, size, bold]) => ({ kind: "text", value, x: 52, y, size, bold }));
}

const blank = "________________________________________________________";

/** The three-page planning workbook delivered for sample editions. It contains worksheets, not invented advice. */
export function buildSamplePdf(sample: Product): string {
  return buildPdf([
    [
      ...lines([["VACAYCIOUS", 778, 17, true], [sample.title.toUpperCase(), 664, 31, true], ["SAMPLE EDITION / TRAVEL PLANNING WORKSHEET", 623, 12], ["A starting point for your next journey.", 540, 17], [`Region: ${sample.region}`, 495, 12]]),
      { kind: "text", value: "This sample is a planning template. Replace it with your final guide", x: 52, y: 451, size: 11, color: MUTED },
      { kind: "text", value: "before making this product available for public purchase.", x: 52, y: 433, size: 11, color: MUTED },
      ...lines([["Know more. Go well.", 89, 12]]),
    ],
    lines([
      ["VACAYCIOUS / PLAN YOUR DAYS", 778, 18, true],
      ["1. What are you most curious about?", 703, 14], [blank, 669],
      ["2. What pace feels right?", 599, 14], [blank, 565],
      ["3. Which experiences are essential?", 495, 14], [blank, 461],
      ["4. What would you happily leave open?", 391, 14], [blank, 357],
      ["5. Who are you travelling with?", 287, 14], [blank, 253],
      ["SAMPLE EDITION", 68, 10],
    ]),
    lines([
      ["VACAYCIOUS / PRACTICAL NOTES", 778, 18, true],
      ["Budget outline", 711, 15, true],
      ["Transport: ____________________   Stay: ____________________", 665],
      ["Food: ________________________   Activities: _______________", 624],
      ["Buffer: ______________________   Total: ____________________", 583],
      ["Before you go", 497, 15, true],
      ["[ ] Check travel documents and entry requirements", 451],
      ["[ ] Confirm bookings and local transport", 413],
      ["[ ] Save important contacts and offline copies", 375],
      ["[ ] Check current conditions close to departure", 337],
      ["Notes", 250, 15, true], [blank, 210], [blank, 177],
      ["SAMPLE EDITION", 68, 10],
    ]),
  ], sample.title);
}
