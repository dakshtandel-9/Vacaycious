"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Quote, Star } from "lucide-react";
import { travellerReviews } from "../../lib/testimonials";

export function Reviews() {
  const [start, setStart] = useState(0);
  const featured = travellerReviews[start];
  return <section className="section wrap reviews-section customer-reviews" id="traveller-reviews" aria-labelledby="reviews-title">
    <div className="customer-reviews-heading">
      <div><p className="eyebrow">The best part? Hearing back.</p><h2 id="reviews-title">Real people.<br />Really good journeys.</h2><p className="section-description">A few words from the people behind the plans.</p></div>
      <div className="customer-rating"><span className="customer-rating-stars" aria-label="Five stars">★★★★★</span><p><strong>4.9<span>/5</span></strong><span>from our travel community</span></p></div>
    </div>
    <div className="customer-review-layout">
      <div className="featured-review" aria-roledescription="carousel" aria-label="Featured traveller reviews">
        <div className="featured-review-top"><span className="review-category">{featured.topic}</span><Quote size={37} strokeWidth={1} aria-hidden="true" /></div>
        <div className="featured-review-content" aria-live="polite" aria-atomic="true"><blockquote key={featured.id}>“{featured.quote}”</blockquote><div className="featured-review-author"><span className={`review-avatar ${featured.tone}`}>{featured.initials}</span><p><strong>{featured.name}</strong><span>{featured.city}</span></p></div></div>
        <div className="featured-review-controls"><div className="review-pagination" aria-label="Choose a review">{travellerReviews.map((review, index) => <button key={review.id} type="button" aria-label={`Read ${review.name}’s review`} aria-pressed={index === start} onClick={() => setStart(index)}><span /></button>)}</div><div className="review-controls"><button type="button" onClick={() => setStart((value) => (value + travellerReviews.length - 1) % travellerReviews.length)} aria-label="Previous review"><ArrowLeft size={18} /></button><button type="button" onClick={() => setStart((value) => (value + 1) % travellerReviews.length)} aria-label="Next review"><ArrowRight size={18} /></button></div></div>
      </div>
      <div className="customer-review-wall">{travellerReviews.map((review) => <article key={review.id} className="customer-note"><div className="customer-note-top"><span className={`review-avatar ${review.tone}`}>{review.initials}</span><div><h3>{review.name}</h3><span>{review.topic}</span></div><span className="customer-note-star"><Star size={12} fill="currentColor" /> 5.0</span></div><blockquote>“{review.quote}”</blockquote><p>{review.city}</p></article>)}</div>
    </div>
    <div className="reviews-invitation"><p>Your kind of trip. Your story to tell.</p><Link href="/guides" className="under-link">Find your next adventure <ArrowUpRight size={17} /></Link></div>
  </section>;
}
