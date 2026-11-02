import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function SiteFooter() {
  return <footer className="site-footer"><div className="container footer-main">
    <div><Link href="/" className="brand footer-brand"><span className="brand-symbol">E</span><span className="brand-word">EOLAS <i>INTEGRATIONS</i></span></Link><p>Complex systems. Clear solutions.</p></div>
    <div className="footer-links"><span>EXPLORE</span><Link href="/services">Services</Link><Link href="/industries">Industries</Link><Link href="/about">About</Link><Link href="/insights">Insights</Link></div>
    <div className="footer-links"><span>CONNECT</span><Link href="/consultation">Book a consultation <ArrowUpRight size={13} /></Link><a href="mailto:hello@eolasintegrations.com">hello@eolasintegrations.com</a><span>Vancouver, British Columbia</span></div>
  </div><div className="container footer-bottom"><span>&copy; {new Date().getFullYear()} Eolas Integrations</span><span>INDEPENDENT TECHNOLOGY CONSULTING <i>&middot;</i> VANCOUVER, BC</span></div></footer>;
}
