import { env } from "cloudflare:workers";
import { buildSamplePdf } from "./sample-pdf";

export const PRICE_PAISE = 29900;

export type Product = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  region: string;
  image_key: string;
  pdf_key: string;
  sample: number;
  active: number;
  created_at: number;
};

const demos = [
  { id: "demo-bali", slug: "bali-travel-guide", title: "Bali Travel Guide", subtitle: "Culture · Coast · Slow days", region: "Indonesia", image: "bali.jpg", description: "A sample travel-planning workbook inspired by Bali. Use the prompts to shape your route, pace and budget." },
  { id: "demo-switzerland", slug: "switzerland-travel-guide", title: "Switzerland Travel Guide", subtitle: "Alps · Lakes · Scenic routes", region: "Europe", image: "switzerland.jpg", description: "A sample travel-planning workbook inspired by Switzerland. Map out the places, priorities and details that matter to you." },
  { id: "demo-greece", slug: "greece-travel-guide", title: "Greece Travel Guide", subtitle: "Islands · Food · Experiences", region: "Europe", image: "greece.jpg", description: "A sample travel-planning workbook inspired by Greece. Plan your days without losing room for discovery." },
  { id: "demo-japan", slug: "japan-travel-guide", title: "Japan Travel Guide", subtitle: "Culture · Cities · Quiet corners", region: "Asia", image: "japan.jpg", description: "A sample travel-planning workbook inspired by Japan. Capture your ideas, travel rhythm and practical notes." },
  { id: "demo-italy", slug: "italy-travel-guide", title: "Italy Travel Guide", subtitle: "Coast · Culture · Local life", region: "Europe", image: "italy.jpg", description: "A sample travel-planning workbook inspired by Italy. Bring your must-sees and everyday moments into one plan." },
  { id: "demo-thailand", slug: "thailand-travel-guide", title: "Thailand Travel Guide", subtitle: "Beaches · Food · Discovery", region: "Asia", image: "thailand.jpg", description: "A sample travel-planning workbook inspired by Thailand. Gather the details that make a journey feel like yours." },
] as const;

let seedPromise: Promise<void> | null = null;

export async function ensureSeedProducts() {
  if (!seedPromise) {
    seedPromise = seed().catch((error) => {
      seedPromise = null;
      throw error;
    });
  }
  await seedPromise;
}

async function seed() {
  const now = Date.now();
  for (const demo of demos) {
    const pdfKey = `pdf/${demo.id}.pdf`;
    await env.DB.prepare("INSERT OR IGNORE INTO products (id, slug, title, subtitle, description, region, image_key, pdf_key, sample, active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?)")
      .bind(demo.id, demo.slug, demo.title, demo.subtitle, demo.description, demo.region, `/assets/${demo.image}`, pdfKey, now)
      .run();
    if (!(await env.BUCKET.head(pdfKey))) {
      await env.BUCKET.put(pdfKey, buildSamplePdf({ title: demo.title, region: demo.region }), {
        httpMetadata: { contentType: "application/pdf" },
      });
    }
  }
}

export async function listProducts(): Promise<Product[]> {
  await ensureSeedProducts();
  const { results } = await env.DB.prepare("SELECT * FROM products WHERE active = 1 ORDER BY CASE id WHEN 'demo-bali' THEN 0 WHEN 'demo-switzerland' THEN 1 WHEN 'demo-greece' THEN 2 WHEN 'demo-japan' THEN 3 WHEN 'demo-italy' THEN 4 WHEN 'demo-thailand' THEN 5 ELSE 100 END, created_at ASC, title ASC").all<Product>();
  return results;
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  await ensureSeedProducts();
  return (await env.DB.prepare("SELECT * FROM products WHERE slug = ? AND active = 1").bind(slug).first<Product>()) ?? null;
}

export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  await ensureSeedProducts();
  const unique = [...new Set(ids)];
  if (unique.length === 0 || unique.length > 12) return [];
  const placeholders = unique.map(() => "?").join(",");
  const { results } = await env.DB.prepare(`SELECT * FROM products WHERE id IN (${placeholders}) AND active = 1`).bind(...unique).all<Product>();
  return results;
}

export function productImage(product: Product) {
  return product.image_key.startsWith("r2:") ? `/api/covers/${encodeURIComponent(product.id)}` : product.image_key;
}
