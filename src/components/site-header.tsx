"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X, ArrowUpRight } from "lucide-react";

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [["Services", "/services"], ["Industries", "/industries"], ["About", "/about"], ["Insights", "/insights"]];
  return <header className={`site-header ${scrolled ? "is-scrolled" : ""}`}>
    <div className="container header-inner">
      <Link href="/" className="brand" aria-label="Eolas Integrations home"><span className="brand-symbol">E</span><span className="brand-word">EOLAS <i>INTEGRATIONS</i></span></Link>
      <nav className={`desktop-nav ${open ? "nav-open" : ""}`} aria-label="Main navigation">
        {links.map(([label, href]) => <Link key={href} href={href} onClick={() => setOpen(false)}>{label}</Link>)}
        <Link className="nav-cta" href="/consultation" onClick={() => setOpen(false)}>Book a consultation <ArrowUpRight size={15} /></Link>
      </nav>
      <button className="mobile-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
    </div>
  </header>;
}
