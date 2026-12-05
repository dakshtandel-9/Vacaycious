export const PRICE_PAISE = 39900;

// A real launch price: every guide is sold at pricePaise until endsAt, then at its regular catalog price.
// The deadline is the same for every visitor and the order API charges whichever price applies at the time.
export const LAUNCH_OFFER = { pricePaise: 29900, endsAt: Date.parse("2026-10-27T13:00:00+05:30") };

import type { GuidePageContent } from "./guide-content";

export type Product = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  region: string;
  image: string;
  /** A complete book bundle mockup, rendered as one image. */
  mockup?: string;
  sample: boolean;
  /** Finished guide file under /public. Sample editions are generated on download instead. */
  pdf?: string;
  pricePaise?: number;
  coaching?: boolean;
  kind?: "guide" | "package";
  published?: boolean;
  page?: GuidePageContent;
  /** null explicitly disables the default launch offer. */
  offer?: { pricePaise: number; endsAt: number } | null;
};

const products: Product[] = [
  { id: "demo-bali", slug: "bali-travel-guide", title: "Bali Travel Blueprint™", subtitle: "Before You Book Playbook · Bali Edition", region: "Indonesia", image: "/assets/bali.jpg", mockup: "/assets/mockups/bali-guide-bundle.webp", sample: false, pdf: "/files/bali-travel-blueprint.pdf", description: "A 10-page, 10-minute decision guide for Indians planning Bali. Understand destination fit, common mistakes, realistic costs, seasons, stay zones, trip flow and practical essentials before you book." },
  { id: "demo-switzerland", slug: "switzerland-travel-guide", title: "Switzerland Travel Guide", subtitle: "Alps · Lakes · Scenic routes", region: "Europe", image: "/assets/switzerland.jpg", sample: true, description: "A sample travel-planning workbook inspired by Switzerland. Map out the places, priorities and details that matter to you." },
  { id: "demo-greece", slug: "greece-travel-guide", title: "Greece Travel Guide", subtitle: "Islands · Food · Experiences", region: "Europe", image: "/assets/greece.jpg", sample: true, description: "A sample travel-planning workbook inspired by Greece. Plan your days without losing room for discovery." },
  { id: "demo-japan", slug: "japan-travel-guide", title: "Japan Travel Guide", subtitle: "Culture · Cities · Quiet corners", region: "Asia", image: "/assets/japan.jpg", sample: true, description: "A sample travel-planning workbook inspired by Japan. Capture your ideas, travel rhythm and practical notes." },
  { id: "demo-italy", slug: "italy-travel-guide", title: "Italy Travel Guide", subtitle: "Coast · Culture · Local life", region: "Europe", image: "/assets/italy.jpg", sample: true, description: "A sample travel-planning workbook inspired by Italy. Bring your must-sees and everyday moments into one plan." },
  { id: "demo-thailand", slug: "thailand-travel-guide", title: "Thailand Travel Guide", subtitle: "Beaches · Food · Discovery", region: "Asia", image: "/assets/thailand.jpg", sample: true, description: "A sample travel-planning workbook inspired by Thailand. Gather the details that make a journey feel like yours." },
];

// Offered as an upsell after a guide purchase. It is bought through the same checkout, but is not listed as a guide.
export const COACHING: Product = { id: "coaching-1v1", slug: "", title: "1:1 Trip Coaching", subtitle: "Private video call with a Vacaycious planner", region: "Personal", image: "/assets/italy.jpg", sample: false, pricePaise: 199900, coaching: true, description: "A one-to-one call to talk your trip through: route, pace, stay areas and budget, shaped around your dates and the people you are travelling with." };

export function regularPriceOf(product: Pick<Product, "pricePaise">): number {
  return product.pricePaise ?? PRICE_PAISE;
}

export function launchOfferActive(productId: string, now = Date.now()): boolean {
  return now < LAUNCH_OFFER.endsAt && products.some((product) => product.id === productId);
}

export function priceOf(product: Product, now = Date.now()): number {
  const offer = offerOf(product);
  return offer && now < offer.endsAt ? offer.pricePaise : regularPriceOf(product);
}

export function offerOf(product: Pick<Product, "id" | "offer" | "pricePaise">) {
  const offer = product.offer !== undefined ? product.offer : products.some((item) => item.id === product.id) ? LAUNCH_OFFER : null;
  return offer && offer.pricePaise < regularPriceOf(product) ? offer : null;
}

export function formatRupees(paise: number): string {
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}

/** Everything the checkout can sell: the guides plus the coaching session. */
export function listOrderable(): Product[] {
  return [...products, COACHING];
}

export function listProducts(): Product[] {
  return products;
}

export function getProductBySlug(slug: string): Product | null {
  return products.find((product) => product.slug === slug) ?? null;
}
