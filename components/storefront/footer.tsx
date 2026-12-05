import Link from "next/link";

export function StoreFooter() {
  return <footer className="site-footer" id="about">
    <div className="wrap footer-main">
      <div className="footer-brand"><Link href="/" aria-label="Vacaycious home"><img src="/assets/vacaycious-logo.svg" alt="Vacaycious" /></Link><p>Know more. Go well.</p></div>
      <nav aria-label="Explore"><strong>Explore</strong><Link href="/guides">Digital guides</Link><Link href="/#packages">Travel inspiration</Link><Link href="/#consultations">Consultations</Link></nav>
      <nav aria-label="About Vacaycious"><strong>About</strong><Link href="/#why-vacaycious">Our approach</Link><Link href="/#traveller-reviews">Traveller stories</Link><Link href="/#questions">Your questions</Link></nav>
      <nav aria-label="Helpful resources"><strong>Good to know</strong><Link href="/#how-it-works">How it works</Link><a href="/api/free-checklist" download>Free checklist</a><Link href="/account">Your account</Link><Link href="/admin">Admin</Link></nav>
    </div>
    <div className="wrap footer-bottom"><span>© {new Date().getFullYear()} Vacaycious. All rights reserved.</span><span>Digital guides. Thoughtful journeys.</span></div>
  </footer>;
}
