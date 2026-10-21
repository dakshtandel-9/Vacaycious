"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, BookOpenText, CalendarDays, Check, ChevronRight, Download, FileText, LockKeyhole, MapPin, ShoppingCart, X } from "lucide-react";
import { useCart } from "./cart";
import { ProductCard } from "./product-card";
import type { ProductView } from "./types";

const inside = [
  { icon: CalendarDays, title: "Plan your days", text: "A worksheet for your trip rhythm and priorities." },
  { icon: MapPin, title: "Places to explore", text: "Space to collect the places that interest you." },
  { icon: FileText, title: "Budget outline", text: "A simple way to map your expected costs." },
  { icon: BookOpenText, title: "Practical checklist", text: "Keep important preparations in one place." },
];

export function ProductDetail({ product, related }: { product: ProductView; related: ProductView[] }) {
  const [frame, setFrame] = useState(0);
  const [preview, setPreview] = useState(false);
  const cart = useCart();
  useEffect(() => {
    if (!preview) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setPreview(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [preview]);
  const added = cart.ids.includes(product.id);
  return <main className="detail-page wrap">
    <div className="breadcrumb"><Link href="/guides">Guides</Link><span>›</span><span>{product.region}</span><span>›</span><strong>{product.title}</strong></div>
    <div className="detail-top"><div className="detail-gallery"><div className="detail-main-image">
      {frame === 0 && <img src={product.image} alt={product.title} />}
      {frame === 1 && <div className="preview-cover"><span>VACAYCIOUS / DIGITAL GUIDE</span><strong>{product.title}</strong><small>Know more. Go well.</small></div>}
      {frame === 2 && <div className="preview-sheet"><span>VACAYCIOUS / SAMPLE PAGE</span><h3>Plan the journey<br />your way.</h3><p>What are you most curious about?</p><i></i><p>Which moments are essential?</p><i></i><p>What would you happily leave open?</p><i></i></div>}
      <span className="digital-guide-badge"><FileText size={15} /> Digital PDF</span><button className="preview-image-button" type="button" onClick={() => setPreview(true)}><BookOpenText size={17} /> Preview pages</button>
    </div><div className="gallery-thumbs"><button type="button" className={frame === 0 ? "selected" : ""} onClick={() => setFrame(0)} aria-label="View destination photo"><img src={product.image} alt="" /></button><button type="button" className={frame === 1 ? "selected" : ""} onClick={() => setFrame(1)} aria-label="View guide cover"><span className="thumb-cover">{product.title.split(" ")[0]}</span></button><button type="button" className={frame === 2 ? "selected" : ""} onClick={() => setFrame(2)} aria-label="View sample page"><span className="thumb-page">Sample<br />page</span></button><button type="button" className="next-thumb" onClick={() => setFrame((frame + 1) % 3)} aria-label="Next image"><ChevronRight size={20} /></button></div></div>
      <div className="purchase-panel"><span className="soft-badge">{product.sample ? "Sample edition" : "Digital guide"}</span><h1>{product.title}</h1><p className="detail-subtitle">{product.subtitle}</p><p className="detail-description">{product.description}</p><div className="detail-price">₹299 <span>per PDF</span></div><button className="wide-button" type="button" onClick={() => cart.add(product.id)}><ShoppingCart size={19} /> {added ? "Added to cart" : "Add to cart"}</button><Link href={`/checkout?product=${encodeURIComponent(product.id)}`} className="outline-button">Buy now</Link><div className="purchase-perks"><span><Download size={18} /> Download after verified payment</span><span><FileText size={18} /> PDF to keep</span><span><LockKeyhole size={18} /> Razorpay secure checkout</span></div>{product.sample && <p className="sample-callout"><strong>Sample content:</strong> This PDF is a three-page planning workbook. Replace it with your finished guide from the admin page before opening the store publicly.</p>}</div>
    </div>
    <div className="feature-ribbon"><span><CalendarDays size={20} /> Planning worksheet</span><span><MapPin size={20} /> Destination inspiration</span><span><FileText size={20} /> Budget outline</span><span><Check size={20} /> Practical checklist</span></div>
    <section className="detail-inside"><div><p className="eyebrow">Explore the pages</p><h2>What’s inside<br />this guide?</h2><p className="inside-intro">A simple travel planning toolkit you can make your own.</p><div className="inside-list">{inside.map((entry) => <details key={entry.title}><summary><span><entry.icon size={20} /></span><strong>{entry.title}</strong><ChevronRight size={17} /></summary><p>{entry.text}</p></details>)}</div></div><div className="inside-preview"><div className="inside-preview-top" style={{ backgroundImage: `linear-gradient(90deg,rgba(28,20,42,.68),rgba(28,20,42,.2)),url('${product.image}')` }}><h3>Take a quick look<br />inside the guide</h3><p>See sample pages and what you’ll receive.</p><button type="button" onClick={() => setPreview(true)}><BookOpenText size={17} /> Open preview</button></div><div className="paper-spread"><div className="paper-one"><small>VACAYCIOUS</small><strong>{product.title}</strong><span>TRAVEL PLANNING WORKBOOK</span></div><div className="paper-two"><small>01 / YOUR JOURNEY</small><strong>Make space for<br />what matters.</strong><span>Ideas · route · pace · practical notes</span></div></div><div className="help-note"><span><BookOpenText size={19} /></span><p><strong>Made to be useful</strong><br />Save, print, or revisit your PDF whenever you plan.</p></div></div></section>
    <section className="related-section"><div className="related-head"><h2>You might also like</h2><Link href="/guides">View all guides <ArrowRight size={17} /></Link></div><div className="product-grid">{related.map((item) => <ProductCard key={item.id} product={item} />)}</div></section>
    {preview && <div className="preview-modal" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setPreview(false); }}><div className="preview-dialog" role="dialog" aria-modal="true" aria-labelledby="preview-title"><button type="button" className="modal-close" onClick={() => setPreview(false)} aria-label="Close preview"><X size={22} /></button><p className="eyebrow">Sample pages</p><h2 id="preview-title">A look inside {product.title}</h2><div className="modal-pages"><div className="modal-cover"><span>VACAYCIOUS</span><strong>{product.title}</strong><small>Know more. Go well.</small></div><div className="modal-sheet"><span>YOUR JOURNEY</span><h3>Start with better questions.</h3><p>What kind of day feels right to you?</p><i></i><p>What would make this trip yours?</p><i></i><p>What should you prepare before you go?</p><i></i></div></div><p>This is a visual sample of the planning format. The downloadable PDF is available after purchase.</p></div></div>}
  </main>;
}
