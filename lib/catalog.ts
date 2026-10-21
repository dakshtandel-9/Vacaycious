export const PRICE_PAISE = 29900;

export type Product = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  region: string;
  image: string;
  sample: boolean;
};

const products: Product[] = [
  { id: "demo-bali", slug: "bali-travel-guide", title: "Bali Travel Blueprint™", subtitle: "Before You Book Playbook · Bali Edition", region: "Indonesia", image: "/assets/bali.jpg", sample: false, description: "A 10-page, 10-minute decision guide for Indians planning Bali. Understand destination fit, common mistakes, realistic costs, seasons, stay zones, trip flow and practical essentials before you book." },
  { id: "demo-switzerland", slug: "switzerland-travel-guide", title: "Switzerland Travel Guide", subtitle: "Alps · Lakes · Scenic routes", region: "Europe", image: "/assets/switzerland.jpg", sample: true, description: "A sample travel-planning workbook inspired by Switzerland. Map out the places, priorities and details that matter to you." },
  { id: "demo-greece", slug: "greece-travel-guide", title: "Greece Travel Guide", subtitle: "Islands · Food · Experiences", region: "Europe", image: "/assets/greece.jpg", sample: true, description: "A sample travel-planning workbook inspired by Greece. Plan your days without losing room for discovery." },
  { id: "demo-japan", slug: "japan-travel-guide", title: "Japan Travel Guide", subtitle: "Culture · Cities · Quiet corners", region: "Asia", image: "/assets/japan.jpg", sample: true, description: "A sample travel-planning workbook inspired by Japan. Capture your ideas, travel rhythm and practical notes." },
  { id: "demo-italy", slug: "italy-travel-guide", title: "Italy Travel Guide", subtitle: "Coast · Culture · Local life", region: "Europe", image: "/assets/italy.jpg", sample: true, description: "A sample travel-planning workbook inspired by Italy. Bring your must-sees and everyday moments into one plan." },
  { id: "demo-thailand", slug: "thailand-travel-guide", title: "Thailand Travel Guide", subtitle: "Beaches · Food · Discovery", region: "Asia", image: "/assets/thailand.jpg", sample: true, description: "A sample travel-planning workbook inspired by Thailand. Gather the details that make a journey feel like yours." },
];

export function listProducts(): Product[] {
  return products;
}

export function getProductBySlug(slug: string): Product | null {
  return products.find((product) => product.slug === slug) ?? null;
}
