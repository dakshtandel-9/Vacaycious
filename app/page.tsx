import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BedDouble, CalendarDays, Check, Gem, Plus, TrainFront, UtensilsCrossed, Wallet } from "lucide-react";
import { listProducts, loadSharedGuideContent } from "../lib/catalog-store";
import { COACHING, formatRupees, listProducts as inspirationProducts, priceOf } from "../lib/catalog";
import { toView } from "../lib/product-view";
import { ClientVideoTestimonials } from "../components/storefront/client-video-testimonials";
import { TravellerReviewRail } from "../components/storefront/traveller-review-rail";
import { OpenWayMotion } from "../components/storefront/open-way-motion";
import { SkyHero, type HeroDestination, type HeroScene } from "../components/storefront/sky-hero";
import type { ProductView } from "../components/storefront/types";
import "./open-way.css";
import "./sky-hero.css";

export const revalidate = 300;

const destinationOrder = ["demo-bali", "demo-thailand", "demo-japan", "demo-greece", "demo-switzerland", "demo-italy"];
const destinationBlurb: Record<string, string> = {
  "demo-bali": "Temples, beaches and a slower pace of life.",
  "demo-thailand": "Island escapes, vibrant cities and incredible food.",
  "demo-japan": "Ancient traditions, modern cities and seasonal beauty.",
  "demo-greece": "Island hopping, historic cities and coastal charm.",
  "demo-switzerland": "Snowy peaks, charming towns and scenic rail journeys.",
  "demo-italy": "Timeless cities, coastal towns and incredible cuisine.",
};
const routePath = "M0 60C80 60 140 100 200 100C300 100 500 18 600 100C700 18 900 18 1000 100C1070 30 1140 20 1200 20";
// A small airliner seen from above, nose pointing along +x, centred on 0,0.
const planePath = "M17 0c0-1.6-1.9-2.2-4-2.2L-12-2l-4.5-.8V2.8L-12 2l25 .2c2.1 0 4-.6 4-2.2ZM4-2.1-4-15h-4l3 12.9ZM4 2.1-4 15h-4l3-12.9ZM-11-1.9l-4-6.6h-2.6l2.4 6.7ZM-11 1.9l-4 6.6h-2.6l2.4-6.7Z";
const statement = "We are not a travel agency. We are the guide you read first, the planner you talk to next, and the journey that follows.";
const inside = [
  { icon: CalendarDays, text: "Day-by-day itineraries" },
  { icon: BedDouble, text: "Where to stay, area by area" },
  { icon: UtensilsCrossed, text: "Food and local favourites" },
  { icon: TrainFront, text: "Transport, from airport to day trips" },
  { icon: Wallet, text: "Budget pointers" },
  { icon: Gem, text: "Must-sees and hidden gems" },
];
// Illustrative only: how scattered questions become a plan on a 1:1 call.
const notes = [
  { scrap: "Ubud or Seminyak??", clean: "Days 1–3 · Ubud, temples and rice terraces", x: "4%", y: "30%", r: "-6deg" },
  { scrap: "best month to go?", clean: "When · dry season, April to October", x: "50%", y: "-40%", r: "5deg" },
  { scrap: "is 7 days enough?", clean: "Days 4–5 · a slower stretch by the coast", x: "28%", y: "60%", r: "-3deg" },
  { scrap: "where to stay w/ kids", clean: "Stays · family-friendly areas shortlisted", x: "2%", y: "90%", r: "4deg" },
  { scrap: "scooter or driver?", clean: "Getting around · driver days vs scooter days", x: "44%", y: "-10%", r: "-5deg" },
  { scrap: "budget per day…", clean: "Budget · stays, food and transport costed", x: "56%", y: "40%", r: "6deg" },
];
const faqs = [
  { question: "What format are the guides in?", answer: "Our guides are digital PDFs. Save your guide to your phone, tablet or laptop, or print it to take along on your trip." },
  { question: "How soon will I receive my guide?", answer: "Your guide is ready to download on the order confirmation page immediately after payment. You can also find it in your account using your checkout email." },
  { question: "What happens on a 1:1 call?", answer: "We talk your trip through together: route, pace, stay areas and budget, shaped around your dates and the people you are travelling with." },
  { question: "Can you plan the whole journey for me?", answer: "Yes. After your call we can build the itinerary or a complete destination package around what you need. Every journey starts with that 1:1 conversation." },
  { question: "Will I get a refund if I’m not happy?", answer: "If something isn’t right with your guide or download, contact us with your order details. We’ll help you resolve it and explain the options for your purchase." },
  { question: "Are the guides suitable for solo travellers?", answer: "Yes. You can adapt the planning tips to a solo trip, a couple’s getaway or a holiday with friends and family. Check each guide’s details to see what’s included." },
];

const destinationOf = (product: ProductView) => product.title.replace(/ Travel (Blueprint™|Guide).*$/, "");
const sky = (name: string) => `/assets/home/sky/${name}.webp`;
// Each destination's sunrise for the hero. Bali uses the hero's own sky.
// /home1: each destination brings its own whole scene, a still and a looping video.
const scene = (name: string): HeroScene => ({ poster: `/assets/home/scenes/${name}.webp`, video: `/assets/home/scenes/${name}.mp4` });
const heroScenes: Record<string, HeroScene> = {
  "demo-bali": scene("bali"),
  "demo-thailand": scene("thailand"),
  "demo-japan": scene("japan"),
  "demo-greece": scene("greece"),
  "demo-switzerland": scene("switzerland"),
  "demo-italy": scene("italy"),
};

/** A full-bleed sky photograph behind a card. */
function Plate({ name, className = "" }: { name: string; className?: string }) {
  return <div className={`ow-plate ${className}`} aria-hidden="true"><Image src={sky(name)} alt="" fill sizes="100vw" /></div>;
}

/** The time-of-day label that opens each card. */
function Chip({ time, children, dark }: { time: string; children: React.ReactNode; dark?: boolean }) {
  return <p className={dark ? "ow-chip ow-chip-dark" : "ow-chip"}><time>{time}</time>{children}</p>;
}

// Catalog images may use arbitrary admin-hosted URLs, and the decorative clouds are plain layers; keep native images here.
/* eslint-disable @next/next/no-img-element */
function ShelfCard({ product, available }: { product: ProductView; available: boolean }) {
  const name = destinationOf(product);
  const href = available ? `/guides/${product.slug}` : "/guides";
  return <Link href={href} className="ow-card" aria-label={available ? `${name} guide, ${formatRupees(product.pricePaise)}` : `${name} guide, coming soon`}>
    <img src={product.image} alt="" loading="lazy" />
    <span className="ow-card-tag">{available ? (product.sample ? "Sample workbook" : "Travel guide") : "Coming soon"}</span>
    <span className="ow-card-glass">
      <small>{product.region}</small>
      <strong>{name}</strong>
      <span>{destinationBlurb[product.id] || product.description.split(/(?<=\.)\s/)[0]}</span>
      <b>{available ? formatRupees(product.pricePaise) : "Soon"}<i><ArrowUpRight size={16} aria-hidden="true" /></i></b>
    </span>
  </Link>;
}

export default async function Home() {
  const [catalog, shared] = await Promise.all([listProducts(), loadSharedGuideContent()]);
  const products = catalog.map(toView);
  const guides = products.filter((product) => product.kind !== "package");
  const byId = new Map(products.map((product) => [product.id, product]));
  const previews = inspirationProducts().filter((product) => !byId.has(product.id)).map(toView);
  const shelf = [...guides, ...previews].sort((a, b) => {
    const ai = destinationOrder.indexOf(a.id), bi = destinationOrder.indexOf(b.id);
    return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
  });
  const bali = byId.get("demo-bali");
  const sampleHref = bali ? `/guides/${bali.slug}#inside` : "/guides";
  const fromPrice = guides.length ? formatRupees(Math.min(...guides.map((guide) => guide.pricePaise))) : null;
  const coachingHref = `/checkout?product=${COACHING.id}`;
  const coachingPrice = formatRupees(priceOf(COACHING));
  const words = statement.split(" ");
  const heroDestinations: HeroDestination[] = shelf.slice(0, 6).map((product) => {
    const available = byId.has(product.id);
    return {
      name: destinationOf(product),
      image: product.image,
      blurb: destinationBlurb[product.id] || product.description.split(/(?<=\.)\s/)[0],
      href: available ? `/guides/${product.slug}` : "/guides",
      label: available ? (product.sample ? "Sample workbook" : `Guide · ${formatRupees(product.pricePaise)}`) : "Guide coming soon",
      scene: heroScenes[product.id],
    };
  });
  const showProof = shared.videos.enabled || shared.reviews.enabled;

  // Below the hero the page is one day above the clouds. Each card slides over the one before it.
  return <main className="ow">
    <OpenWayMotion />

    {/* Hero: each destination is its own looping scene, with a cloud pass between them. */}
    <SkyHero destinations={heroDestinations} guidesHref="#guides" coachingHref={coachingHref} scenes />

    {/* Morning. Words light up as you scroll. */}
    <section className="ow-sheet ow-statement" id="why-vacaycious" data-card data-scene aria-label="What Vacaycious is">
      <div className="ow-pin">
        <div className="ow-morning" aria-hidden="true"><img src={sky("bank")} alt="" /><img src={sky("puff")} alt="" /><img src={sky("puff")} alt="" /></div>
        <div className="ow-wrap">
          <Chip time="07:10">Why Vacaycious</Chip>
          <p className="ow-words">{words.map((word, i) => <span key={i} style={{ "--i": i / words.length } as React.CSSProperties}>{word} </span>)}</p>
        </div>
      </div>
    </section>

    {/* Midday. A contrail draws through the three stops and a plane flies along it. */}
    <section className="ow-sheet ow-route" id="how-it-works" data-card data-scene aria-labelledby="ow-route-title">
      <div className="ow-pin">
        <Plate name="midday" />
        <div className="ow-wrap" data-fit>
          <div className="ow-head"><Chip time="12:00">How it works</Chip><h2 id="ow-route-title">One route. Three stops.</h2></div>
          <div className="ow-route-map">
            {/* The pins sit at x = 200, 600, 1000 on y = 100; every arc stays above them, clear of the cards. */}
            <svg className="ow-route-line" viewBox="0 0 1200 200" aria-hidden="true">
              <path id="ow-route-path" d={routePath} pathLength={1} />
              <path className="ow-route-glow" d={routePath} pathLength={1} />
              <path className="ow-route-ink" d={routePath} pathLength={1} />
              <g className="ow-plane" data-along="#ow-route-path"><path d={planePath} /></g>
            </svg>
            <span className="ow-route-rail" aria-hidden="true"><span /></span>
            <ol>
              <li style={{ "--t": 0.14 } as React.CSSProperties}><span className="ow-pin-dot">01</span><div className="ow-stop ow-glass"><small>Instant PDF</small><h3>Know the place</h3><p>Destination guides with day-by-day plans, stays, food and transport.</p><Link href="#guides">{fromPrice ? `From ${fromPrice}` : "Browse guides"} <ArrowRight size={15} aria-hidden="true" /></Link></div></li>
              <li style={{ "--t": 0.5 } as React.CSSProperties}><span className="ow-pin-dot">02</span><div className="ow-stop ow-glass"><small>Private video call</small><h3>Make it personal</h3><p>A 1:1 call to shape your route, pace, stay areas and budget.</p><Link href="#consultations">{coachingPrice} · 1:1 call <ArrowRight size={15} aria-hidden="true" /></Link></div></li>
              <li style={{ "--t": 0.86 } as React.CSSProperties}><span className="ow-pin-dot">03</span><div className="ow-stop ow-glass"><small>Built around your call</small><h3>Let us plan the journey</h3><p>Your itinerary or a complete destination package, ready to travel.</p><Link href="#packages">Planned journeys <ArrowRight size={15} aria-hidden="true" /></Link></div></li>
            </ol>
          </div>
        </div>
      </div>
    </section>

    {/* Afternoon. Chapter 01: scrolling slides the guide shelf sideways, then what is inside a guide. */}
    <div className="ow-sheet ow-guides" data-card>
      <section className="ow-shelf" id="guides" data-scene aria-labelledby="ow-shelf-title">
        <div className="ow-pin">
          <div className="ow-drift" aria-hidden="true"><img src={sky("puff")} alt="" /><img src={sky("puff")} alt="" /></div>
          <div className="ow-wrap ow-head ow-head-split"><div><Chip time="15:30">Chapter 01</Chip><h2 id="ow-shelf-title">Know the place.</h2><p>Beautifully designed destination guides for the trip you are already dreaming about.</p></div><Link href="/guides" className="ow-btn ow-btn-glass">See all guides <ArrowRight size={16} aria-hidden="true" /></Link></div>
          <div className="ow-shelf-viewport"><div className="ow-track" data-track>
            {shelf.slice(0, 6).map((product) => <ShelfCard key={product.id} product={product} available={byId.has(product.id)} />)}
            <Link href="/guides" className="ow-card ow-card-all ow-glass"><small>Every destination</small><span>All guides</span><i><ArrowRight size={26} strokeWidth={1.6} aria-hidden="true" /></i></Link>
          </div></div>
        </div>
      </section>

      <section className="ow-inside ow-wrap" aria-labelledby="ow-inside-title">
        <figure className="ow-inside-art ow-glass" data-reveal>
          <Image src="/assets/home/bali-editorial-spread.webp" alt="Pages from the Bali travel guide, with an itinerary and destination photography" width={1774} height={887} sizes="(max-width: 900px) 100vw, 56vw" />
          <figcaption className="ow-glass">Inside the Bali guide</figcaption>
        </figure>
        <div className="ow-inside-copy" data-reveal>
          <Chip time="16:10">Inside every guide</Chip>
          <h2 id="ow-inside-title">Everything you would spend weeks searching for.</h2>
          <ul>{inside.map(({ icon: Icon, text }) => <li key={text} className="ow-glass"><Icon size={18} aria-hidden="true" />{text}</li>)}</ul>
          <Link href={sampleHref} className="ow-btn ow-btn-primary">Look inside the Bali guide <ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
      </section>
    </div>

    {/* Golden hour. Chapter 02: scattered questions come together into a plan. */}
    <section className="ow-sheet ow-coach" id="consultations" data-card data-scene aria-labelledby="ow-coach-title">
      <div className="ow-pin">
        <Plate name="golden" />
        <div className="ow-wrap ow-coach-inner" data-fit>
          <div className="ow-coach-copy ow-glass"><Chip time="17:45">Chapter 02</Chip><h2 id="ow-coach-title">Make it personal.</h2><p>{COACHING.description}</p><p className="ow-price"><strong>{coachingPrice}</strong> · private video call with a Vacaycious planner</p><Link href={coachingHref} className="ow-btn ow-btn-primary">Book a 1:1 call <ArrowRight size={17} aria-hidden="true" /></Link></div>
          <div className="ow-desk ow-glass" aria-label="Example: questions before a call become a plan after it">
            <p className="ow-desk-title"><span>Your questions</span><span>Your plan, after one call</span></p>
            <ul>{notes.map((note) => <li key={note.clean} style={{ "--x": note.x, "--y": note.y, "--r": note.r } as React.CSSProperties}><span className="ow-scrap" aria-hidden="true">{note.scrap}</span><span className="ow-clean"><Check size={15} aria-hidden="true" />{note.clean}</span></li>)}</ul>
            <p className="ow-desk-foot">Example plan for a 7-day Bali trip</p>
          </div>
        </div>
      </div>
    </section>

    {/* Sunset. Chapter 03: a window onto Bali opens to full screen. */}
    <section className="ow-sheet ow-journey" id="packages" data-card data-scene data-end="0.45" aria-labelledby="ow-journey-title">
      <div className="ow-pin">
        <div className="ow-journey-window" aria-hidden="true"><Image src="/assets/home/open-way/bali-temple-gate.jpg" alt="" fill sizes="100vw" /></div>
        <div className="ow-wrap ow-journey-copy"><div className="ow-journey-panel ow-glass ow-glass-dark" data-fit>
          <Chip time="18:20" dark>Chapter 03</Chip>
          <h2 id="ow-journey-title">Let us plan the journey.</h2>
          <p>Itineraries and complete destination packages, built around everything we learnt on your call. All that is left is to go.</p>
          <ol><li><span>1</span>Read the guide</li><li><span>2</span>Talk it through</li><li><span>3</span>Travel</li></ol>
          <div className="ow-actions"><Link href={coachingHref} className="ow-btn ow-btn-light">Plan my journey <ArrowRight size={17} aria-hidden="true" /></Link><span className="ow-note-light">Every journey starts with a 1:1 call.</span></div>
        </div></div>
      </div>
    </section>

    {/* Dusk. Client stories and reviews. */}
    {showProof && <div className="ow-sheet ow-dusk" data-card>
      <Plate name="dusk" className="ow-plate-top" />
      {shared.videos.enabled && <div className="ow-proof" id="client-stories"><ClientVideoTestimonials stories={shared.videos.items} heading={shared.videos} /></div>}
      {shared.reviews.enabled && <div className="ow-proof" id="traveller-reviews"><TravellerReviewRail reviews={shared.reviews.items} heading={shared.reviews} /></div>}
    </div>}

    {/* Night. Our story and questions under the stars. */}
    <div className="ow-sheet ow-night" data-card>
      <Plate name="night" className="ow-plate-top" />
      <section className="ow-about ow-wrap" id="about" aria-labelledby="ow-about-title">
        <figure className="ow-glass ow-glass-dark" data-reveal><Image src="/assets/amalfi-traveller.webp" alt="A traveller in a sunhat looking across the Amalfi Coast" width={1300} height={867} sizes="(max-width: 900px) 100vw, 46vw" /></figure>
        <div className="ow-about-copy ow-glass ow-glass-dark" data-reveal><Chip time="21:30" dark>Our story</Chip><h2 id="ow-about-title">Built by a fellow traveller.</h2><p>Vacaycious was created out of a love for meaningful travel and a wish to make planning simpler. Every guide is carefully researched, beautifully designed and based on real travel experience, and when you want more, there is a real person to talk to.</p></div>
      </section>
      <section className="ow-faq ow-wrap" id="questions" aria-labelledby="ow-faq-title">
        <div className="ow-head" data-reveal><Chip time="22:40" dark>Questions</Chip><h2 id="ow-faq-title">Your questions, answered.</h2></div>
        <div className="ow-faq-list">{faqs.map((faq) => <details key={faq.question} className="ow-glass ow-glass-dark"><summary>{faq.question}<Plus size={16} aria-hidden="true" /></summary><p>{faq.answer}</p></details>)}</div>
      </section>
    </div>

    {/* Sunrise again: the next trip. */}
    <section className="ow-sheet ow-finale" data-card aria-labelledby="ow-finale-title">
      <Plate name="sky" />
      <div className="ow-finale-bank" aria-hidden="true"><img src={sky("bank")} alt="" /></div>
      <div className="ow-finale-panel ow-glass" data-reveal>
        <Chip time="05:50">Your next trip</Chip>
        <h2 id="ow-finale-title">Know more. Go well.</h2>
        <p>Good trips start with a better plan.</p>
        <div className="ow-actions"><Link href="/guides" className="ow-btn ow-btn-primary">Explore the guides <ArrowRight size={17} aria-hidden="true" /></Link><Link href={coachingHref} className="ow-btn ow-btn-glass">Book a 1:1 call</Link></div>
      </div>
    </section>
  </main>;
}
