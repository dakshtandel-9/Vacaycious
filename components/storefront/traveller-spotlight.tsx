import Link from "next/link";
import { ArrowUpRight, Quote, Star } from "lucide-react";
import { travellerReviews } from "../../lib/testimonials";

export function TravellerSpotlight() {
  const [featured, ...others] = travellerReviews;
  return <section className="traveller-spotlight" aria-labelledby="spotlight-title">
    <div className="wrap spotlight-layout">
      <div className="spotlight-intro">
        <p className="eyebrow">A little reassurance</p>
        <h2 id="spotlight-title">Less second-guessing.<br />More looking forward.</h2>
        <p>Good advice makes a difference. Here’s how it felt for the people who took it along.</p>
        <Link href="#traveller-reviews" className="under-link">In our travellers’ words <ArrowUpRight size={17} /></Link>
      </div>
      <figure className="spotlight-quote">
        <Quote size={30} strokeWidth={1.2} aria-hidden="true" />
        <blockquote>“{featured.quote}”</blockquote>
        <figcaption><span className={`review-avatar ${featured.tone}`}>{featured.initials}</span><div><strong>{featured.name}</strong><span>{featured.city} · {featured.topic}</span></div><span className="spotlight-stars" aria-label="5 out of 5 stars">★★★★★</span></figcaption>
      </figure>
      <div className="spotlight-notes">{others.map((review) => <figure key={review.id}><Star size={15} fill="currentColor" aria-hidden="true" /><blockquote>“{review.excerpt}”</blockquote><figcaption>{review.name}<span> · {review.city.split(",")[0]}</span></figcaption></figure>)}</div>
    </div>
  </section>;
}
