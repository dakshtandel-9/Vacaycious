import { z } from "zod";

// These names map to the bundled Lucide library; no third-party scripts or icon HTML are saved.
export const iconNames = ["Compass", "BookOpenText", "MapPin", "IndianRupee", "BedDouble", "Map", "CalendarDays", "ShieldCheck", "Plane", "Sparkles", "FileText", "Download", "CircleCheck", "Palmtree", "Heart", "Star", "Camera", "Coffee", "Utensils", "Car", "Train", "Ship", "Mountain", "Sun", "Globe", "Wallet", "Users", "Clock", "Luggage", "Ticket", "Phone", "Wifi"] as const;
const short = z.string().trim().max(240);
const copy = z.string().trim().max(3000);
export const mediaUrl = z.string().trim().max(1500).refine((value) => !value || /^\/(?!\/)[^\s\\]*$/.test(value) || (() => { try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password; } catch { return false; } })(), "Use a local /path or an https:// URL.");
const link = mediaUrl;
const image = z.object({ image: mediaUrl, alt: short });
const feature = z.object({ icon: z.enum(iconNames), title: short, text: copy });
const notes = z.array(z.object({ icon: z.enum(iconNames), text: short })).max(8);
const heading = { enabled: z.boolean(), title: short, text: copy };

export const guidePageSchema = z.object({
  hero: z.object({ ...heading, eyebrow: short, image: mediaUrl, alt: short, button: short, previewButton: short, notes }),
  ribbon: z.object({ enabled: z.boolean(), items: z.array(feature).length(4) }),
  inside: z.object({ ...heading, items: z.array(feature).min(1).max(16) }),
  showcase: z.object({ ...heading, eyebrow: short, image: mediaUrl, alt: short, button: short, notes }),
  places: z.object({ ...heading, mode: z.enum(["images", "icons"]), items: z.array(z.object({ ...feature.shape, ...image.shape })).min(1).max(12) }),
  offer: z.object({ ...heading, eyebrow: short, image: mediaUrl, alt: short, button: short, cartButton: short, addedButton: short, viewCartButton: short, secureText: short, note: short, points: z.array(short).min(1).max(12) }),
  cta: z.object({ ...heading, eyebrow: short, image: mediaUrl, alt: short, button: short }),
  preview: z.object({ eyebrow: short, title: short, text: copy, button: short, images: z.array(image).max(12) }),
  purchaseBar: z.object({ text: short, priceNote: short, cartButton: short, viewCartButton: short, buyButton: short }),
  popup: z.object({ enabled: z.boolean(), image: mediaUrl, title: short, text: copy, button: short, dismissButton: short }),
});
export type GuidePageContent = z.infer<typeof guidePageSchema>;

type SourceProduct = { id: string; title: string; description: string; image: string; mockup?: string; sample: boolean; page?: GuidePageContent };
export function defaultGuidePage(product: SourceProduct): GuidePageContent {
  const bali = product.id === "demo-bali" && !product.sample;
  const destination = product.title.replace(/ Travel (Blueprint™|Guide).*$/, "");
  const button = `Get the ${destination} guide – {price}`;
  const delivery = [{ icon: "Download" as const, text: "PDF download" }, { icon: "FileText" as const, text: "Digital guide" }, { icon: "CircleCheck" as const, text: "Yours to keep" }];
  const features = (items: string[][]) => items.map(([icon, title, text]) => ({ icon: icon as typeof iconNames[number], title, text }));
  return {
    hero: { enabled: true, eyebrow: product.sample ? "SAMPLE PLANNING WORKBOOK" : "", title: `Plan your perfect\n${destination} trip with\nconfidence.`, text: bali ? "A little clarity before a big adventure. Discover where to stay, what to budget and what to know before you book your Bali trip." : product.description, image: product.image, alt: `${destination} travel inspiration`, button, previewButton: "Preview pages", notes: [{ icon: "FileText", text: `${product.title} · ${bali ? 10 : 3} pages` }, ...delivery.filter((_, i) => i !== 1)] },
    ribbon: { enabled: true, items: features([
      ["Compass", bali ? "Before you book" : "Plan your journey", bali ? "Make confident decisions" : "Capture your travel priorities"],
      ["BookOpenText", bali ? "10 illustrated pages" : "3 workbook pages", bali ? "An easy 10-minute read" : "A simple planning template"],
      ["MapPin", bali ? "Stay zones & trip flow" : "Your trip, your pace", `Find your kind of ${destination}`],
      ["IndianRupee", bali ? "Realistic budgets" : "Budget worksheet", bali ? "Spend with clarity" : "Outline your expected costs"],
    ]) },
    inside: { enabled: true, title: "What’s inside the guide?", text: bali ? "The decisions that matter, made a little easier. All in one practical PDF." : "Your priorities, trip rhythm and practical notes. Together in a three-page sample workbook.", items: features(bali ? [
      ["Compass", "Is Bali right for you?", "Find your fit, your pace and your kind of trip."], ["BedDouble", "Where to stay", "Understand the areas before you book your stay."], ["IndianRupee", "Real trip costs", "Budget, mid-range and premium spending styles."], ["Map", "Plan your trip flow", "Connect your stay zones with fewer tiring transfers."], ["CalendarDays", "When to go", "Seasons, crowds and the trade-offs to consider."], ["ShieldCheck", "Mistakes to avoid", "Sidestep the common first-trip planning traps."], ["Plane", "Arrival essentials", "The practical things to prepare before you fly."], ["Sparkles", "Travel with confidence", "Food, culture, comfort and useful digital tools."],
    ] : [["Compass", "Find your focus", "Write down what you’re most curious about."], ["CalendarDays", "Set your pace", "Choose the rhythm you want for your days."], ["MapPin", "Your essential experiences", "Collect the moments that matter most to you."], ["Sparkles", "Leave room to explore", "Decide what you would happily leave open."], ["IndianRupee", "Outline your budget", "Plan transport, stays, food and activities."], ["Plane", "Before-you-go checklist", "Keep travel documents and booking reminders together."], ["Map", "Your travel companions", "Consider who you’re sharing the journey with."], ["FileText", "Practical notes", "Keep useful details and your own reminders close."]]) },
    showcase: { enabled: true, eyebrow: "SMALL READ. BETTER DECISIONS.", title: `Your ${destination} trip starts\nwith a clearer picture.`, text: bali ? "A compact guide for Indian travellers, filled with the things you’ll wish you knew before booking. Understand the costs, choose your stay areas and find a pace that feels like you." : "Turn your ideas into a starting point for your journey. Use the sample worksheets to choose your priorities, think through your budget and keep preparations in one place.", image: product.mockup || product.image, alt: `${destination} travel guide mockup`, button, notes: delivery },
    places: { enabled: true, mode: bali ? "images" : "icons", title: bali ? "One island. So many ways to explore." : "Make the journey your own.", text: bali ? "From peaceful rice terraces to coastal days. Find the Bali that fits your travel style." : "A little space for the plans, priorities and moments that matter to you.", items: bali ? [
      { title: "South Bali", image: "/assets/bali/islands.webp", alt: "A beachside sunset in South Bali" }, { title: "Ubud", image: "/assets/bali/ubud.webp", alt: "Green rice terraces and palms in Ubud" }, { title: "Nusa Penida", image: "/assets/bali/coast.webp", alt: "Cliffs and turquoise sea on Nusa Penida" }, { title: "Bali’s lake temples", image: "/assets/bali/temple.webp", alt: "Ulun Danu Bratan temple reflected in the lake" },
    ].map((item) => ({ ...item, icon: "MapPin", text: "" })) : features([["Compass", "Your priorities", "What are you most curious about?"], ["CalendarDays", "Your pace", "How do you want your days to feel?"], ["IndianRupee", "Your budget", "What will you set aside for the trip?"], ["Plane", "Your preparations", "What needs a little attention before you go?"]]).map((item) => ({ ...item, image: "", alt: "" })) },
    offer: { enabled: true, eyebrow: "YOUR NEXT ADVENTURE, A LITTLE CLEARER", title: `Make your ${destination} plans\nwith confidence.`, text: "", image: product.mockup || product.image, alt: `${destination} guide bundle`, button, cartButton: "Prefer to browse? Add to cart", addedButton: "Added to cart", viewCartButton: "View your cart", secureText: "Secure checkout with Razorpay", note: "Plan less.\nExplore more.", points: bali ? ["10 illustrated pages of practical guidance", "PDF download after verified payment", "Written with Indian travellers in mind", "Save it, revisit it, or print it"] : ["Three-page sample planning workbook", "Plan your days and your travel budget", "Preparation checklist and practical notes", "PDF download after verified payment"] },
    cta: { enabled: true, eyebrow: `YOUR ${destination.toUpperCase()} ADVENTURE STARTS HERE`, title: "Get the guide. Plan better.\nTravel smarter.", text: "Same place.\nA better experience.", image: bali ? "/assets/bali/islands.webp" : product.image, alt: "", button },
    preview: { eyebrow: "A LITTLE LOOK INSIDE", title: product.title, text: bali ? "Real pages from your 10-page guide." : "A visual preview of the three-page sample workbook layout.", button: "Get the complete guide – {price}", images: bali ? [1, 3, 5].map((page) => ({ image: `/assets/bali-preview-${page}.jpg`, alt: `Page ${page} of ${product.title}` })) : [] },
    purchaseBar: { text: "Digital PDF · Yours to keep", priceNote: "One-time", cartButton: "Add to cart", viewCartButton: "View cart", buyButton: "Buy now" },
    popup: { enabled: true, image: bali ? "/assets/bali/coast.webp" : product.image, title: `Start planning your ${destination} trip.`, text: product.sample ? "A three-page sample workbook for your plans, budget and practical notes. One payment, PDF to keep." : "A practical digital guide. One payment, PDF to keep.", button, dismissButton: "Maybe later" },
  };
}

export function guidePage(product: SourceProduct): GuidePageContent { return product.page || defaultGuidePage(product); }
export function fillPrice(text: string, price: string) { return text.replaceAll("{price}", price); }

export const sharedGuideSchema = z.object({
  videos: z.object({ ...heading, eyebrow: short, items: z.array(z.object({ id: short.min(1), title: short.min(1, "Add a reel name."), subtitle: short, src: mediaUrl.refine(Boolean, "Upload a video or paste a video link."), poster: mediaUrl.refine(Boolean, "Add a cover image."), preview: z.boolean() })).max(30) }),
  reviews: z.object({ ...heading, eyebrow: short, items: z.array(z.object({ id: short.min(1), name: short.min(1), city: short, initials: short, tone: z.enum(["rose", "sand", "lilac"]), topic: short, quote: copy.min(1), sample: z.boolean(), avatar: mediaUrl, illustrativeAvatar: z.boolean() })).max(100) }),
  faq: z.object({ enabled: z.boolean(), title: short, items: z.array(z.object({ question: short.min(1), answer: copy.min(1) })).max(30), helpIcon: z.enum(iconNames), helpTitle: short, helpText: copy, button: short, href: link.refine(Boolean, "Add a link.") }),
});
export type SharedGuideContent = z.infer<typeof sharedGuideSchema>;
