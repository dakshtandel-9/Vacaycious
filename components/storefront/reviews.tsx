"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Star } from "lucide-react";

const reviews = [
  { name: "Riya S.", city: "Bangalore, India", initials: "RS", tone: "rose", quote: "The Bali guide was super detailed and saved me so much time. The tips were practical and actually useful!" },
  { name: "Arjun M.", city: "Mumbai, India", initials: "AM", tone: "sand", quote: "I booked a consultation call and got a completely personalized itinerary. Best travel decision ever!" },
  { name: "Neha K.", city: "Delhi, India", initials: "NK", tone: "lilac", quote: "Their Europe package was seamless from start to end. Great support throughout the trip." },
];

export function Reviews() {
  const [start, setStart] = useState(0);
  return <section className="section wrap reviews-section" aria-labelledby="reviews-title">
    <div className="reviews-head"><div><p className="eyebrow">Travellers love Vacaycious</p><h2 id="reviews-title">Real people.<br />Real journeys.</h2></div><div className="reviews-meta"><div className="review-score"><span className="stars" aria-label="Five stars">★★★★★</span><strong>4.9/5</strong></div><p>from 1,000+ happy travellers</p></div><div className="review-controls"><button type="button" onClick={() => setStart((start + reviews.length - 1) % reviews.length)} aria-label="Previous reviews"><ArrowLeft size={18} /></button><button type="button" onClick={() => setStart((start + 1) % reviews.length)} aria-label="Next reviews"><ArrowRight size={18} /></button></div></div>
    <div className="review-grid">{reviews.map((_, offset) => { const review = reviews[(start + offset) % reviews.length]; return <article className="review-card" key={review.name}><div className="review-card-top"><span className={`review-avatar ${review.tone}`}>{review.initials}</span><blockquote>“{review.quote}”</blockquote></div><div className="review-card-bottom"><div className="review-stars" aria-label="Five out of five stars">{Array.from({ length: 5 }, (_, index) => <Star key={index} size={15} fill="currentColor" />)}</div><p><strong>{review.name}</strong><span>{review.city}</span></p></div></article>; })}</div>
  </section>;
}
