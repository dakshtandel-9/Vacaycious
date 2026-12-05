/** Existing storefront reviews, shared across the homepage's testimonial treatments. */
export const travellerReviews = [
  {
    id: "riya-bali",
    name: "Riya S.",
    city: "Bangalore, India",
    initials: "RS",
    tone: "rose",
    topic: "The Bali guide",
    quote: "The Bali guide was super detailed and saved me so much time. The tips were practical and actually useful!",
    excerpt: "The tips were practical and actually useful!",
  },
  {
    id: "arjun-consultation",
    name: "Arjun M.",
    city: "Mumbai, India",
    initials: "AM",
    tone: "sand",
    topic: "A personal consultation",
    quote: "I booked a consultation call and got a completely personalized itinerary. Best travel decision ever!",
    excerpt: "Best travel decision ever!",
  },
  {
    id: "neha-europe",
    name: "Neha K.",
    city: "Delhi, India",
    initials: "NK",
    tone: "lilac",
    topic: "A European escape",
    quote: "Their Europe package was seamless from start to end. Great support throughout the trip.",
    excerpt: "Great support throughout the trip.",
  },
] as const;

export type TravellerReview = {
  id: string;
  name: string;
  city: string;
  initials: string;
  tone: string;
  topic: string;
  quote: string;
  sample?: boolean;
  avatar?: string;
  illustrativeAvatar?: boolean;
};

/** Product-page layout samples are marked so they remain distinct from supplied reviews. */
export const productDetailReviews: readonly TravellerReview[] = [
  ...travellerReviews.map((review, index) => ({ ...review, avatar: `/assets/review-portraits/${["riya", "arjun", "neha"][index]}.webp`, illustrativeAvatar: true })),
  { id: "sample-ananya", avatar: "/assets/review-portraits/ananya.webp", illustrativeAvatar: true, name: "Ananya P.", city: "Pune, India", initials: "AP", tone: "sand", topic: "Bali planning", sample: true, quote: "I wanted a trip that felt relaxed, rather than a race between places. Having a clearer sense of the areas and travel times made planning feel much easier." },
  { id: "sample-kabir", avatar: "/assets/review-portraits/kabir.webp", illustrativeAvatar: true, name: "Kabir R.", city: "Hyderabad, India", initials: "KR", tone: "lilac", topic: "Our first Bali trip", sample: true, quote: "The practical details were what I needed most. I could sit down with my partner, talk through our budget and decide what kind of Bali trip we actually wanted." },
  { id: "sample-meera", avatar: "/assets/review-portraits/meera.webp", illustrativeAvatar: true, name: "Meera D.", city: "Chennai, India", initials: "MD", tone: "rose", topic: "A little more clarity", sample: true, quote: "There is so much travel advice to sort through. A short, focused guide helped me bring my questions together and feel more confident about the next step." },
  { id: "sample-rohan", avatar: "/assets/review-portraits/rohan.webp", illustrativeAvatar: true, name: "Rohan K.", city: "Ahmedabad, India", initials: "RK", tone: "sand", topic: "Choosing our stay areas", sample: true, quote: "We were about to spread our stays across too many places. Thinking about the pace of the trip first helped us choose fewer stops and leave room to enjoy them." },
  { id: "sample-ishita", avatar: "/assets/review-portraits/ishita.webp", illustrativeAvatar: true, name: "Ishita M.", city: "Kolkata, India", initials: "IM", tone: "lilac", topic: "Before the bookings", sample: true, quote: "It was useful to think about the season, comfort and everyday costs before getting carried away with hotel photos. Our plans felt a lot more considered afterwards." },
  { id: "sample-dev", avatar: "/assets/review-portraits/dev.webp", illustrativeAvatar: true, name: "Dev A.", city: "Jaipur, India", initials: "DA", tone: "rose", topic: "A trip at our own pace", sample: true, quote: "I liked being encouraged to plan around what we enjoy. We kept the experiences that mattered to us and stopped trying to fit everyone else’s itinerary into ours." },
  { id: "sample-sana", avatar: "/assets/review-portraits/sana.webp", illustrativeAvatar: true, name: "Sana T.", city: "Kochi, India", initials: "ST", tone: "sand", topic: "The practical side of travel", sample: true, quote: "A little preparation goes a long way. Getting the practical questions out of the way early gave us more space to look forward to the trip itself." },
];
