import Link from "next/link";

export function StoreFooter() {
  return <footer className="site-footer" id="about"><div className="wrap footer-main"><div><Link href="/"><img src="/assets/vacaycious-logo.svg" alt="Vacaycious" /></Link><p>Know more. Go well.</p></div><nav aria-label="Footer navigation"><Link href="/guides">Guides</Link><Link href="/#consultations">Consultations</Link><Link href="/#packages">Travel Packages</Link><Link href="/#about">About</Link><Link href="/admin">Admin</Link></nav></div><div className="wrap footer-bottom"><span>© {new Date().getFullYear()} Vacaycious. All rights reserved.</span><span>Digital guides · Thoughtful journeys</span></div></footer>;
}
