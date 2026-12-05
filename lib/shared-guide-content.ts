import { productDetailReviews } from "./testimonials";
import type { SharedGuideContent } from "./guide-content";

/** One set of social proof and FAQs for every guide/product page. */
export const defaultSharedGuideContent: SharedGuideContent = {
  videos: { enabled: true, eyebrow: "THE PEOPLE BEHIND THE PLANS", title: "Clients speak about us.", text: "Sample clips · Client stories coming soon", items: [
    { id: "shared-discoveries", title: "Shared discoveries", subtitle: "", src: "/videos/shared-discoveries.mp4", poster: "/assets/shared-discoveries.webp", preview: true },
    { id: "good-company", title: "Good company", subtitle: "", src: "/videos/good-company.mp4", poster: "/assets/good-company.webp", preview: true },
    { id: "different-perspective", title: "A different perspective", subtitle: "", src: "/videos/a-different-perspective.mp4", poster: "/assets/a-different-perspective.webp", preview: true },
  ] },
  reviews: { enabled: true, eyebrow: "A LITTLE REASSURANCE", title: "What travellers are saying", text: "A few words from our guides, consultations and journeys.", items: productDetailReviews.map((review) => ({ ...review, tone: review.tone as "rose" | "sand" | "lilac", sample: review.sample || false, avatar: review.avatar || "", illustrativeAvatar: review.illustrativeAvatar || false })) },
  faq: { enabled: true, title: "Frequently asked questions", helpIcon: "Palmtree", helpTitle: "Still have questions?", helpText: "A little guidance goes a long way.\nExplore how we can help with your trip.", button: "Talk travel with us", href: "/#consultations", items: [
    { question: "Is this a physical book?", answer: "This is a digital PDF, so you can save it to your phone, tablet or computer. You can also print it if you prefer reading on paper." },
    { question: "How will I receive the guide?", answer: "After your payment is verified, your PDF download is available on the confirmation page and in your account." },
    { question: "What does the guide include?", answer: "The contents and edition are described on each product page. Sample editions are planning workbooks; finished guides have their own destination advice. Check the preview before buying. Travel bookings and personal coaching are separate services." },
    { question: "Is the information up to date?", answer: "Check the edition date inside your guide. Costs, entry requirements and transport options can change, so verify current official information before booking." },
    { question: "Will this help first-time travellers?", answer: "The guides help you organise your priorities and practical questions before your trip. Read the product description and preview to choose the right guide for you." },
  ] },
};
