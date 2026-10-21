"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, BookOpenText, CalendarDays, Check, ChevronRight, Clock3, Compass, Download, FileText, IndianRupee, LockKeyhole, MapPin, Plane, ShieldCheck, ShoppingCart, X } from "lucide-react";
import { useCart } from "./cart";
import { ProductCard } from "./product-card";
import type { ProductView } from "./types";

const baliInside = [
  { icon: Compass, title: "Is Bali right for you?", text: "A travel-style fit check that looks at pace, expectations, comfort and who you are travelling with." },
  { icon: ShieldCheck, title: "Five mistakes to avoid", text: "Overpacked days, poorly located stays, influencer itineraries and the ground realities that often catch travellers out." },
  { icon: IndianRupee, title: "The real cost of a Bali trip", text: "Budget, mid-range and premium examples, plus flight considerations, daily cash and easy-to-miss costs." },
  { icon: CalendarDays, title: "When Bali feels best", text: "A practical look at seasons, crowds, pricing and the trade-offs between them." },
  { icon: MapPin, title: "Where to stay and how to move", text: "South Bali, Ubud, Nusa Penida and the Gili Islands, with a calmer way to plan your trip flow." },
  { icon: Plane, title: "Comfort and arrival essentials", text: "Food, culture, safety, stay selection and the digital tools worth preparing before you fly." },
];

const sampleInside = [
  { icon: CalendarDays, title: "Plan your days", text: "A worksheet for your trip rhythm and priorities." },
  { icon: MapPin, title: "Places to explore", text: "Space to collect the places that interest you." },
  { icon: IndianRupee, title: "Budget outline", text: "A simple way to map your expected costs." },
  { icon: BookOpenText, title: "Practical checklist", text: "Keep important preparations in one place." },
];

const baliPreview = ["/assets/bali-preview-1.jpg", "/assets/bali-preview-3.jpg", "/assets/bali-preview-5.jpg"];

export function ProductDetail({ product, related }: { product: ProductView; related: ProductView[] }) {
  const [frame, setFrame] = useState(0);
  const [preview, setPreview] = useState(false);
  const cart = useCart();
  const isBali = product.id === "demo-bali" && !product.sample;
  const inside = isBali ? baliInside : sampleInside;
  const frameCount = isBali ? 4 : 3;
  const added = cart.ids.includes(product.id);

  useEffect(() => {
    if (!preview) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setPreview(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [preview]);

  return <main className="detail-page wrap">
    <div className="breadcrumb"><Link href="/guides">Guides</Link><span>›</span><span>{product.region}</span><span>›</span><strong>{product.title}</strong></div>
    <div className="detail-top">
      <div className="detail-gallery">
        <div className="detail-main-image">
          {frame === 0 && <img src={product.image} alt={product.title} />}
          {isBali && frame > 0 && <img className="pdf-gallery-image" src={baliPreview[frame - 1]} alt={"Preview of page " + [1, 3, 5][frame - 1] + " of the Bali PDF"} />}
          {!isBali && frame === 1 && <div className="preview-cover"><span>VACAYCIOUS / DIGITAL GUIDE</span><strong>{product.title}</strong><small>Know more. Go well.</small></div>}
          {!isBali && frame === 2 && <div className="preview-sheet"><span>VACAYCIOUS / SAMPLE PAGE</span><h3>Plan the journey<br />your way.</h3><p>What are you most curious about?</p><i></i><p>Which moments are essential?</p><i></i><p>What would you happily leave open?</p><i></i></div>}
          <span className="digital-guide-badge"><FileText size={15} /> {isBali ? "10-page PDF" : "Digital PDF"}</span>
          <button className="preview-image-button" type="button" onClick={() => setPreview(true)}><BookOpenText size={17} /> Preview pages</button>
        </div>
        <div className="gallery-thumbs">
          <button type="button" className={frame === 0 ? "selected" : ""} onClick={() => setFrame(0)} aria-label="View destination photo"><img src={product.image} alt="" /></button>
          {isBali ? baliPreview.map((src, index) => <button key={src} type="button" className={frame === index + 1 ? "selected" : ""} onClick={() => setFrame(index + 1)} aria-label={"View PDF preview page " + [1, 3, 5][index]}><img className="pdf-thumb" src={src} alt="" /></button>) : <>
            <button type="button" className={frame === 1 ? "selected" : ""} onClick={() => setFrame(1)} aria-label="View guide cover"><span className="thumb-cover">{product.title.split(" ")[0]}</span></button>
            <button type="button" className={frame === 2 ? "selected" : ""} onClick={() => setFrame(2)} aria-label="View sample page"><span className="thumb-page">Sample<br />page</span></button>
          </>}
          <button type="button" className="next-thumb" onClick={() => setFrame((frame + 1) % frameCount)} aria-label="Next image"><ChevronRight size={20} /></button>
        </div>
      </div>
      <div className="purchase-panel">
        <span className="soft-badge">{product.sample ? "Sample edition" : isBali ? "Before You Book Playbook™" : "Digital guide"}</span>
        <h1>{product.title}</h1>
        <p className="detail-subtitle">{product.subtitle}</p>
        {isBali && <div className="edition-meta"><span><BookOpenText size={16} /> 10 illustrated pages</span><span><Clock3 size={16} /> 10-minute read</span><span><Compass size={16} /> For Indian travellers</span></div>}
        <p className="detail-description">{product.description}</p>
        {isBali && <ul className="purchase-points"><li><Check size={17} /> Decide if Bali fits your travel style</li><li><Check size={17} /> Understand costs, stay areas and timing</li><li><Check size={17} /> Avoid common first-trip planning mistakes</li></ul>}
        <div className="detail-price">₹299 <span>one-time · PDF download</span></div>
        <button className="wide-button" type="button" onClick={() => cart.add(product.id)}><ShoppingCart size={19} /> {added ? "Added to cart" : "Add to cart"}</button>
        <Link href={"/checkout?product=" + encodeURIComponent(product.id)} className="outline-button">Buy now</Link>
        <div className="purchase-perks"><span><Download size={18} /> Download after verified payment</span><span><FileText size={18} /> PDF to keep</span><span><LockKeyhole size={18} /> Razorpay secure checkout</span></div>
        {product.sample && <p className="sample-callout"><strong>Sample content:</strong> This PDF is a three-page planning workbook. Replace it with your finished guide from the admin page before opening the store publicly.</p>}
      </div>
    </div>

    <div className="feature-ribbon">{(isBali ? [
      { icon: Compass, text: "Destination fit" }, { icon: IndianRupee, text: "Real trip costs" }, { icon: MapPin, text: "Stay-area decisions" }, { icon: Plane, text: "Practical essentials" },
    ] : [
      { icon: CalendarDays, text: "Planning worksheet" }, { icon: MapPin, text: "Destination inspiration" }, { icon: FileText, text: "Budget outline" }, { icon: Check, text: "Practical checklist" },
    ]).map((feature) => <span key={feature.text}><feature.icon size={20} /> {feature.text}</span>)}</div>

    <section className="detail-inside">
      <div><p className="eyebrow">Explore the pages</p><h2>What’s inside<br />this guide?</h2><p className="inside-intro">{isBali ? "A compact decision guide for a better-informed Bali trip, from the first question to the final booking choice." : "A simple travel planning toolkit you can make your own."}</p><div className="inside-list">{inside.map((entry) => <details key={entry.title}><summary><span><entry.icon size={20} /></span><strong>{entry.title}</strong><ChevronRight size={17} /></summary><p>{entry.text}</p></details>)}</div></div>
      <div className="inside-preview">
        <div className="inside-preview-top" style={{ backgroundImage: "linear-gradient(90deg,rgba(28,20,42,.70),rgba(28,20,42,.18)),url('" + product.image + "')" }}><h3>Take a quick look<br />inside the guide</h3><p>{isBali ? "Real pages from the Bali Travel Blueprint." : "See sample pages and what you’ll receive."}</p><button type="button" onClick={() => setPreview(true)}><BookOpenText size={17} /> Open preview</button></div>
        <div className="paper-spread">{isBali ? <><img src={baliPreview[0]} alt="Bali preview page one" /><img src={baliPreview[1]} alt="Bali preview page three" /></> : <><div className="paper-one"><small>VACAYCIOUS</small><strong>{product.title}</strong><span>TRAVEL PLANNING WORKBOOK</span></div><div className="paper-two"><small>01 / YOUR JOURNEY</small><strong>Make space for<br />what matters.</strong><span>Ideas · route · pace · practical notes</span></div></>}</div>
        <div className="help-note"><span><BookOpenText size={19} /></span><p><strong>{isBali ? "A real guide, ready to read" : "Made to be useful"}</strong><br />{isBali ? "10-page PDF · Last updated July 2026 · Read on your phone or print it." : "Save, print, or revisit your PDF whenever you plan."}</p></div>
      </div>
    </section>

    <section className="detail-value">
      <div className="detail-value-intro"><p className="eyebrow">Plan with clarity</p><h2>{isBali ? "The decisions that make or break a Bali trip." : "A guide you can actually use."}</h2><p>{isBali ? "This is not a fixed itinerary. It helps you choose the right season, stay zones, pace and budget for the kind of trip you want." : "A place to put your travel thoughts, priorities and practical details together before you go."}</p></div>
      <div className="detail-value-grid">{(isBali ? [
        { number: "01", title: "Choose your Bali", text: "See who enjoys the destination most, and where expectations can go wrong." },
        { number: "02", title: "Spend with eyes open", text: "Compare budget styles and spot costs that are easy to overlook." },
        { number: "03", title: "Move more thoughtfully", text: "Understand the main stay zones and why too many transfers can drain a trip." },
      ] : [
        { number: "01", title: "Find your focus", text: "Collect the experiences and places that matter most to you." },
        { number: "02", title: "Set your pace", text: "Sketch a trip rhythm with room to breathe." },
        { number: "03", title: "Keep notes close", text: "Bring budget and practical reminders into one PDF." },
      ]).map((value) => <article key={value.number}><span>{value.number}</span><h3>{value.title}</h3><p>{value.text}</p></article>)}</div>
    </section>

    <section className="detail-faq"><div><p className="eyebrow">Good to know</p><h2>Questions, answered.</h2><p>Everything you need to feel confident before you buy.</p></div><div className="faq-list">
      <details><summary>What do I receive after payment?<ChevronRight size={18} /></summary><p>You’ll receive a PDF download on your confirmation page and a private download link by email once delivery email is configured.</p></details>
      <details><summary>Is this a fixed day-by-day itinerary?<ChevronRight size={18} /></summary><p>{isBali ? "No. The Bali Travel Blueprint™ is a 10-page pre-booking decision guide, designed to help you choose areas, pace, timing and spending style. It does not book your trip or create a personal itinerary." : "No. This sample edition is a planning workbook for organising your own ideas."}</p></details>
      <details><summary>Can I read it on my phone?<ChevronRight size={18} /></summary><p>Yes. The PDF can be saved to your phone, tablet or computer and revisited whenever you plan.</p></details>
      {isBali && <details><summary>How current is the information?<ChevronRight size={18} /></summary><p>The edition is marked July 2026. Costs, flight options and entry rules can change, so check current official information before booking.</p></details>}
    </div></section>

    <section className="detail-final-cta"><div><p className="eyebrow">Ready when you are</p><h2>{isBali ? "Make your Bali choices with confidence." : "Your next journey starts with a plan."}</h2><p>{isBali ? "A 10-minute read that helps you make the decisions before the bookings." : "A simple PDF to help you turn ideas into a journey."}</p></div><div><strong>₹299</strong><Link href={"/checkout?product=" + encodeURIComponent(product.id)} className="white-button">Buy now <ArrowRight size={18} /></Link><small>Secure payment · PDF download</small></div></section>

    <section className="related-section"><div className="related-head"><h2>You might also like</h2><Link href="/guides">View all guides <ArrowRight size={17} /></Link></div><div className="product-grid">{related.map((item) => <ProductCard key={item.id} product={item} />)}</div></section>

    {preview && <div className="preview-modal" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setPreview(false); }}><div className="preview-dialog" role="dialog" aria-modal="true" aria-labelledby="preview-title"><button type="button" className="modal-close" onClick={() => setPreview(false)} aria-label="Close preview"><X size={22} /></button><p className="eyebrow">Preview pages</p><h2 id="preview-title">A look inside {product.title}</h2>{isBali ? <div className="modal-real-pages">{baliPreview.map((src, index) => <figure key={src}><img src={src} alt={"Preview of Bali guide page " + [1, 3, 5][index]} /><figcaption>Page {[1, 3, 5][index]} of 10</figcaption></figure>)}</div> : <div className="modal-pages"><div className="modal-cover"><span>VACAYCIOUS</span><strong>{product.title}</strong><small>Know more. Go well.</small></div><div className="modal-sheet"><span>YOUR JOURNEY</span><h3>Start with better questions.</h3><p>What kind of day feels right to you?</p><i></i><p>What would make this trip yours?</p><i></i><p>What should you prepare before you go?</p><i></i></div></div>}<p>{isBali ? "These are selected preview pages. The complete 10-page PDF is available after purchase." : "This is a visual sample of the planning format. The downloadable PDF is available after purchase."}</p></div></div>}
  </main>;
}
