import type { Metadata } from "next";
import Link from "next/link";
import { Download, ExternalLink, Pencil, Plus } from "lucide-react";
import { DeleteProductButton } from "../../../components/admin/delete-product-button";
import { Badge, PageHead } from "../../../components/admin/ui";
import { getAdmin } from "../../../lib/admin-auth";
import { loadAdminData, productStats } from "../../../lib/admin-data";
import { formatDate, rupees } from "../../../lib/admin-shared";
import { priceOf } from "../../../lib/catalog";
import { COACHING } from "../../../lib/catalog";
import { loadCatalog } from "../../../lib/catalog-store";
import { mediaKeysIn, readR2Config } from "../../../lib/r2-config";
export const metadata: Metadata = { title: "Guides" };

export default async function AdminGuides({ searchParams }: { searchParams: Promise<{ deleted?: string; files?: string; left?: string }> }) {
  if (!(await getAdmin())) return null;
  const { deleted, files, left } = await searchParams;
  const r2 = readR2Config(process.env);
  const mediaConfig = { publicUrl: r2.ready ? r2.config.publicUrl : "" };
  const removedFiles = Number(files) || 0;
  const leftFiles = Number(left) || 0;
  const data = await loadAdminData();
  const rows = productStats(data, [...await loadCatalog(), COACHING]).sort((a, b) => b.revenuePaise - a.revenuePaise);
  const units = rows.reduce((sum, row) => sum + row.units, 0);
  return <>
    <PageHead eyebrow="Catalog" title="Guides and products" lead={`${units} sold in total. Manage product pages, prices, images and downloadable PDFs.`}><Link className="adm-btn" href="/admin/content">Shared reels, reviews & FAQ</Link><Link className="adm-btn primary" href="/admin/guides/new"><Plus size={16} />Create product</Link></PageHead>
    {deleted && <p className={`adm-message ${leftFiles ? "bad" : "good"} adm-delete-result`} role="status">{`Deleted ${deleted.slice(0, 180)}${removedFiles ? ` and removed ${removedFiles} file${removedFiles === 1 ? "" : "s"} from R2` : ""}.`}{leftFiles > 0 && ` ${leftFiles} file${leftFiles === 1 ? "" : "s"} couldn’t be removed from R2; the file keys are in the server log.`}</p>}
    <section className="adm-card flush">
      <table className="adm-table rows">
        <thead><tr><th scope="col">Item</th><th scope="col">Type</th><th scope="col" className="adm-num">Price</th><th scope="col" className="adm-num">Sold</th><th scope="col" className="adm-num">Revenue</th><th scope="col">Last sale</th><th scope="col"><span className="adm-sr">Links</span></th></tr></thead>
        <tbody>{rows.map(({ product, units: sold, revenuePaise, lastSoldAt }) => <tr key={product.id}>
          <td data-label="Item"><span className="adm-product">{product.coaching ? <span className="adm-product-icon" aria-hidden="true">1:1</span> : <img src={product.image} alt="" />}<span><strong>{product.title}</strong><small>{product.subtitle}</small></span></span></td>
          <td data-label="Type">{product.coaching ? <Badge tone="accent">Coaching</Badge> : <>{product.published === false && <Badge tone="neutral">Draft</Badge>}{product.kind === "package" && <Badge tone="accent">Package</Badge>}{product.sample ? <Badge tone="warn">Sample edition</Badge> : <Badge tone="good">Finished guide</Badge>}</>}</td>
          <td data-label="Price" className="adm-num">{rupees(priceOf(product))}</td>
          <td data-label="Sold" className="adm-num">{sold}</td>
          <td data-label="Revenue" className="adm-num"><strong>{rupees(revenuePaise)}</strong></td>
          <td data-label="Last sale">{formatDate(lastSoldAt)}</td>
          <td className="adm-cell-action">{!product.coaching && <span className="adm-row-links"><Link href={`/admin/guides/${product.id}`} className="adm-btn" aria-label={`Edit ${product.title}`}><Pencil size={14} />Edit</Link>{product.published !== false && <><Link href={`/guides/${product.slug}`} className="adm-icon-btn" title="View guide page" aria-label={`View ${product.title} page`}><ExternalLink size={15} /></Link><a href={`/download/${product.id}`} download className="adm-icon-btn" title="Download PDF" aria-label={`Download ${product.title} PDF`}><Download size={15} /></a></>}<DeleteProductButton id={product.id} title={product.title} sold={sold} files={mediaKeysIn(product, mediaConfig).size} /></span>}</td>
        </tr>)}</tbody>
      </table>
    </section>
  </>;
}
