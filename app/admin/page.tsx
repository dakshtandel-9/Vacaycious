import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { env } from "cloudflare:workers";
import { FileText, LockKeyhole, Plus, UploadCloud } from "lucide-react";
import { ensureSeedProducts, type Product } from "../../lib/catalog";
import { isAdmin } from "../../lib/security";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin" };

const errors: Record<string, string> = {
  invalid: "Incorrect password. Please try again.", locked: "Too many attempts. Please wait 15 minutes and try again.", setup: "The admin password and session secret need to be configured.",
  fields: "Please complete every field and choose both a PDF and a cover image.", size: "PDF must be under 20 MB and the cover under 5 MB.", type: "Choose a valid PDF and a JPG, PNG or WebP cover image.", upload: "Upload failed. Please try again.",
};

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ error?: string; created?: string; updated?: string; replaced?: string }> }) {
  const query = await searchParams;
  const authenticated = await isAdmin((await headers()).get("cookie"));
  if (!authenticated) return <main className="wrap utility-page admin-login"><div className="admin-login-card"><span className="form-icon"><LockKeyhole size={25} /></span><p className="eyebrow">Store management</p><h1>Welcome back.</h1><p>Sign in to add and manage your digital guides.</p>{query.error && <p className="form-message" role="alert">{errors[query.error] || "Please try again."}</p>}<form action="/api/admin/login" method="post"><label>Admin password<input type="password" name="password" required autoComplete="current-password" placeholder="Enter password" /></label><button type="submit" className="pill-button">Sign in →</button></form></div></main>;
  await ensureSeedProducts();
  const { results: products } = await env.DB.prepare("SELECT * FROM products ORDER BY created_at ASC, title ASC").all<Product>();
  return <main className="wrap utility-page admin-page"><div className="admin-head"><div><p className="eyebrow">Store management</p><h1>Digital products.</h1><p className="utility-lead">Upload a PDF and cover to publish a new ₹299 guide.</p></div><form action="/api/admin/logout" method="post"><button className="plain-button" type="submit">Sign out</button></form></div>
    {query.error && <p className="form-message" role="alert">{errors[query.error] || "Please try again."}</p>}{query.created && <p className="success-message" role="status">Product published successfully.</p>}{query.updated && <p className="success-message" role="status">Product visibility updated.</p>}{query.replaced && <p className="success-message" role="status">PDF replaced successfully. Earlier purchases retain their original file.</p>}
    <div className="admin-layout"><section className="admin-upload"><span className="form-icon"><Plus size={24} /></span><h2>Add a product</h2><p>Products appear in the guide collection as soon as the upload completes.</p><form action="/api/admin/products" method="post" encType="multipart/form-data"><label>Guide title<input name="title" required minLength={3} maxLength={90} placeholder="e.g. Portugal Travel Guide" /></label><label>Short subtitle<input name="subtitle" required maxLength={110} placeholder="Coast · Culture · Local tips" /></label><label>Region<input name="region" required maxLength={60} placeholder="e.g. Europe" /></label><label>Description<textarea name="description" required minLength={10} maxLength={1000} rows={4} placeholder="Tell customers what this PDF includes." /></label><label className="file-label"><UploadCloud size={22} /><span>PDF file <small>Up to 20 MB</small></span><input name="pdf" type="file" accept="application/pdf,.pdf" required /></label><label className="file-label"><UploadCloud size={22} /><span>Cover image <small>JPG, PNG or WebP · Up to 5 MB</small></span><input name="cover" type="file" accept="image/jpeg,image/png,image/webp" required /></label><button type="submit" className="pill-button">Publish guide →</button></form></section><section className="admin-products"><div className="admin-products-heading"><h2>Products</h2><span>{products.length} total</span></div><p>All PDFs are stored privately. A purchased file is delivered only after verified payment.</p>{products.map((product) => <article className="admin-product" key={product.id}><img src={product.image_key.startsWith("r2:") ? `/api/covers/${product.id}` : product.image_key} alt="" /><div className="admin-product-main"><strong>{product.title}</strong><span>₹299 · {product.sample ? "Sample PDF" : "Uploaded PDF"} · {product.active ? "Visible" : "Hidden"}</span><Link href={`/guides/${product.slug}`}>View product ↗</Link></div><div className="admin-product-actions"><form action={`/api/admin/products/${product.id}/pdf`} method="post" encType="multipart/form-data"><label title="Replace PDF"><FileText size={15} /> Replace PDF<input name="pdf" type="file" accept="application/pdf,.pdf" required /></label><button type="submit">Upload</button></form><form action={`/api/admin/products/${product.id}`} method="post"><input type="hidden" name="active" value={product.active ? "0" : "1"} /><button type="submit">{product.active ? "Hide" : "Show"}</button></form></div></article>)}</section></div>
  </main>;
}
