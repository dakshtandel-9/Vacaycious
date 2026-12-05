import { buildPdf, LINE, MUTED, pdfResponse, type PdfItem } from "../../../lib/pdf";

export function GET() {
  const items: PdfItem[] = [
    { kind: "text", value: "VACAYCIOUS", x: 48, y: 785, size: 14, bold: true },
    { kind: "text", value: "Your next great escape.", x: 48, y: 726, size: 29, bold: true },
    { kind: "text", value: "THE TRAVEL PLANNING CHECKLIST", x: 48, y: 695, size: 10, color: MUTED },
    { kind: "text", value: "Destination: __________________  Dates: __________________", x: 48, y: 650, size: 12 },
  ];
  const sections = [
    ["BEFORE YOU BOOK", "Check passport validity, entry requirements and travel advice.", "Set a budget for transport, stays, meals, activities and a buffer.", "Choose a season, travel pace and the places you most want to see."],
    ["BRING THE PLAN TOGETHER", "Compare stay areas and plan realistic travel time between stops.", "Save transport and accommodation confirmations in one place.", "Check insurance options and book time-sensitive experiences."],
    ["BEFORE YOU GO", "Save offline maps, important contacts and copies of documents.", "Check baggage rules, weather, adapters and mobile connectivity.", "Share your itinerary and leave some room for the unexpected."],
  ];
  let y = 602;
  for (const [title, ...checks] of sections) {
    items.push({ kind: "text", value: title, x: 48, y, size: 11, bold: true });
    y -= 30;
    for (const value of checks) {
      items.push({ kind: "text", value: `[ ]  ${value}`, x: 48, y, size: 10 });
      y -= 27;
    }
    y -= 22;
  }
  items.push({ kind: "text", value: "A little room for your own ideas", x: 48, y: 191, size: 12, bold: true });
  for (const ruleY of [165, 137, 109]) items.push({ kind: "rule", x1: 48, x2: 547, y: ruleY, color: LINE });
  items.push({ kind: "text", value: "Know more. Go well.  |  Vacaycious", x: 48, y: 54, size: 9, color: MUTED });
  return pdfResponse(buildPdf([items], "Vacaycious Travel Planning Checklist"), "vacaycious-travel-planning-checklist.pdf");
}
