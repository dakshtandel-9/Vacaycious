"use client";

import Link from "next/link";
import { ContentImage as Image } from "./content-image";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, BookOpenText, Check, CircleCheck, LockKeyhole, Plus, ShoppingCart, Sparkles, X } from "lucide-react";
import { formatRupees } from "../../lib/catalog";
import { fillPrice, guidePage, type SharedGuideContent } from "../../lib/guide-content";
import { defaultSharedGuideContent } from "../../lib/shared-guide-content";
import { ContentIcon } from "./content-icon";
import { useCart } from "./cart";
import { ClientVideoTestimonials } from "./client-video-testimonials";
import { LaunchBar, LaunchPopup, useLaunchActive } from "./launch-offer";
import { TravellerReviewRail } from "./traveller-review-rail";
import { ProductPurchaseBar } from "./product-purchase-bar";
import type { ProductView } from "./types";
import "./bali-guide.css";

function WorkbookPage({ product, page, className = "" }: { product: ProductView; page: number; className?: string }) {
  return <div className={`guide-workbook-page ${className}`}><small>VACAYCIOUS / SAMPLE EDITION</small>{page === 1 ? <><h3>{product.title}</h3><p>A starting point for your next journey.</p><span>Region: {product.region}</span></> : page === 2 ? <><h3>Plan your days</h3>{["What are you most curious about?", "What pace feels right?", "Which experiences are essential?", "What would you happily leave open?", "Who are you travelling with?"].map((question) => <div className="guide-workbook-line" key={question}><p>{question}</p><span /></div>)}</> : <><h3>Practical notes</h3><strong>Budget outline</strong>{["Transport & stays", "Food & activities", "Buffer & total"].map((line) => <div className="guide-workbook-line" key={line}><p>{line}</p><span /></div>)}<strong>Before you go</strong><p>□ Check travel documents<br />□ Confirm bookings<br />□ Save important contacts<br />□ Check current conditions</p></>}<footer>Know more. Go well.</footer></div>;
}


export function GuideLanding({ product, shared = defaultSharedGuideContent, previewMode = false }: { product: ProductView; shared?: SharedGuideContent; previewMode?: boolean }) {
  const page = guidePage(product);
  const cart = useCart();
  const destination = product.title.replace(/ Travel (Blueprint™|Guide).*$/, "");
  const [preview, setPreview] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const heroActionsRef = useRef<HTMLDivElement>(null);
  const offerActive = useLaunchActive(product.id, product.pricePaise < product.regularPaise, product.offer);
  const price = formatRupees(offerActive && product.offer ? product.offer.pricePaise : product.regularPaise);
  const regularPrice = formatRupees(product.regularPaise);
  const checkout = `/checkout?product=${encodeURIComponent(product.id)}`;
  const added = cart.ids.includes(product.id);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !preview) return;
    dialog.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { dialog.close(); document.body.style.overflow = overflow; };
  }, [preview]);
  const buyLink = (label: string) => <Link className="bali-buy" href={checkout}>{fillPrice(label, price)} <ArrowRight size={18} aria-hidden="true" /></Link>;
  const notes = (items: typeof page.hero.notes) => <div className="bali-delivery">{items.map((item, index) => <span key={index}><ContentIcon name={item.icon} />{item.text}</span>)}</div>;
  const bundle = (image: string, alt: string, compact = false) => <div className={`guide-bundle${compact ? " guide-bundle-compact" : ""}`}><Image className="guide-bundle-image" width={1440} height={960} src={image || product.image} alt={alt} sizes="(max-width: 600px) 92vw, (max-width: 1100px) 46vw, 620px" loading="lazy" /></div>;

  return <main className={`bali-landing${product.sample ? " guide-sample-landing" : ""}`}>
    {offerActive && <LaunchBar price={price} regular={regularPrice} checkout={checkout} endsAt={product.offer?.endsAt} />}
    {page.hero.enabled && <section className="bali-hero" aria-labelledby="bali-heading">
      <Image width={1400} height={858} sizes="100vw" className="bali-hero-photo" src={page.hero.image || product.image} alt={page.hero.alt} fetchPriority="high" />
      <div className="bali-container bali-hero-content"><div className="bali-hero-copy">{page.hero.eyebrow && <span className="guide-edition-label">{page.hero.eyebrow}</span>}<h1 id="bali-heading" className="guide-editable-lines">{page.hero.title}</h1><p>{page.hero.text}</p><div ref={heroActionsRef} className="bali-hero-actions">{buyLink(page.hero.button)}<button className="bali-preview-link" onClick={() => setPreview(true)} type="button"><BookOpenText size={17} />{page.hero.previewButton}</button></div>{notes(page.hero.notes)}</div></div>
    </section>}
    {page.ribbon.enabled && <div className="bali-container bali-ribbon">{page.ribbon.items.map((item, index) => <div key={index}><ContentIcon name={item.icon} aria-hidden="true" /><p><strong>{item.title}</strong><span>{item.text}</span></p></div>)}</div>}
    {page.inside.enabled && <section className="bali-container bali-inside" id="inside" aria-labelledby="bali-inside-heading"><div className="bali-section-heading"><h2 id="bali-inside-heading">{page.inside.title}</h2><p>{page.inside.text}</p></div><div className="bali-topic-grid">{page.inside.items.map((item, index) => <article key={index}><ContentIcon name={item.icon} aria-hidden="true" /><h3>{item.title}</h3><p>{item.text}</p></article>)}</div></section>}
    {page.showcase.enabled && <section className="bali-showcase" aria-labelledby="bali-showcase-heading"><div className="bali-container bali-showcase-grid"><button className="bali-mockup-button" type="button" onClick={() => setPreview(true)} aria-label={`Preview ${product.title}`}>{bundle(page.showcase.image, page.showcase.alt)}</button><div className="bali-showcase-copy"><span className="bali-kicker">{page.showcase.eyebrow}</span><h2 id="bali-showcase-heading" className="guide-editable-lines">{page.showcase.title}</h2><p>{page.showcase.text}</p>{buyLink(page.showcase.button)}{notes(page.showcase.notes)}</div></div></section>}
    {page.places.enabled && <section className="bali-container bali-places" aria-labelledby="bali-places-heading"><div className="bali-section-heading"><h2 id="bali-places-heading">{page.places.title}</h2><p>{page.places.text}</p></div><div className={page.places.mode === "images" ? "bali-place-grid" : "guide-planning-grid"}>{page.places.items.map((item, index) => page.places.mode === "images" ? <figure key={index}><Image width={700} height={500} sizes="(max-width: 600px) 45vw, 25vw" src={item.image || product.image} alt={item.alt} loading="lazy" /><figcaption>{item.title}</figcaption></figure> : <article key={index}><ContentIcon name={item.icon} size={30} aria-hidden="true" /><h3>{item.title}</h3><p>{item.text}</p></article>)}</div></section>}
    {shared.videos.enabled && <ClientVideoTestimonials stories={shared.videos.items} heading={shared.videos} />}
    {shared.reviews.enabled && <TravellerReviewRail reviews={shared.reviews.items} heading={shared.reviews} />}
    {page.offer.enabled && <section className="bali-container bali-offer" aria-labelledby="bali-offer-heading"><div className="bali-offer-copy"><span className="bali-kicker">{page.offer.eyebrow}</span><h2 id="bali-offer-heading" className="guide-editable-lines">{page.offer.title} <span>{price}{offerActive && <s>{regularPrice}</s>}</span></h2>{page.offer.text && <p>{page.offer.text}</p>}<ul>{page.offer.points.map((point, index) => <li key={index}><CircleCheck size={17} fill="currentColor" /><span>{point}</span></li>)}</ul>{buyLink(page.offer.button)}<button className="bali-cart-button" type="button" onClick={() => cart.add(product.id)}><ShoppingCart size={16} /><span aria-live="polite">{added ? page.offer.addedButton : page.offer.cartButton}</span>{added && <Check size={15} />}</button>{added && <Link className="bali-cart-view" href="/cart">{page.offer.viewCartButton}<ArrowRight size={14} /></Link>}<p className="bali-secure"><LockKeyhole size={15} />{page.offer.secureText}</p></div><div className="bali-offer-art">{page.offer.note && <span className="bali-offer-note guide-editable-lines" aria-hidden="true">{page.offer.note}<Sparkles size={22} /></span>}{bundle(page.offer.image, page.offer.alt, true)}</div></section>}
    {shared.faq.enabled && <section className="bali-container bali-faq" aria-labelledby="bali-faq-heading"><div><h2 id="bali-faq-heading">{shared.faq.title}</h2><div className="bali-faq-list">{shared.faq.items.map((faq, index) => <details key={index}><summary>{faq.question}<Plus size={16} aria-hidden="true" /></summary><p>{faq.answer}</p></details>)}</div></div><aside className="bali-help"><ContentIcon name={shared.faq.helpIcon} size={36} /><h3>{shared.faq.helpTitle}</h3><p className="guide-editable-lines">{shared.faq.helpText}</p><Link href={shared.faq.href}>{shared.faq.button}<ArrowRight size={14} /></Link></aside></section>}
    {page.cta.enabled && <section className="bali-end" aria-labelledby="bali-end-heading"><Image width={1400} height={2100} sizes="100vw" src={page.cta.image || product.image} alt={page.cta.alt} loading="lazy" /><div className="bali-container"><span>{page.cta.eyebrow}</span><h2 id="bali-end-heading" className="guide-editable-lines">{page.cta.title}</h2>{buyLink(page.cta.button)}<p className="guide-editable-lines">{page.cta.text}</p></div></section>}
    {!previewMode && <ProductPurchaseBar product={product} primaryActionRef={heroActionsRef} price={price} regularPrice={offerActive ? regularPrice : undefined} labels={page.purchaseBar} />}
    {!previewMode && page.popup.enabled && <LaunchPopup key={product.id} productId={product.id} title={product.title} destination={destination} image={page.popup.image || product.image} price={price} regular={regularPrice} checkout={checkout} offerActive={offerActive} sample={product.sample} endsAt={product.offer?.endsAt} content={page.popup} />}
    <dialog ref={dialogRef} className="bali-preview-dialog" aria-labelledby="bali-preview-title" onCancel={() => setPreview(false)} onClose={() => setPreview(false)} onClick={(event) => { if (event.target === event.currentTarget) setPreview(false); }}><div className="bali-preview-content"><button className="bali-modal-close" type="button" aria-label="Close preview" onClick={() => setPreview(false)} autoFocus><X size={23} /></button><span className="bali-kicker">{page.preview.eyebrow}</span><h2 id="bali-preview-title">{page.preview.title}</h2><p>{page.preview.text}</p><div className="bali-preview-pages">{page.preview.images.length ? page.preview.images.map((image, index) => <figure key={index}><Image width={552} height={780} src={image.image || product.image} alt={image.alt} /></figure>) : product.sample ? [1, 2, 3].map((number) => <figure key={number}><WorkbookPage product={product} page={number} /><figcaption>Page {number} of 3</figcaption></figure>) : null}</div>{buyLink(page.preview.button)}</div></dialog>
  </main>;
}
