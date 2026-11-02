import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ThreadMark } from "@/components/thread-mark";
import { Reveal } from "@/components/reveal";

export function InnerLayout({ eyebrow, title, lead, children }: { eyebrow: string; title: React.ReactNode; lead: string; children: React.ReactNode }) {
  return <><SiteHeader /><main><section className="inner-hero"><div className="inner-grid" /><ThreadMark className="inner-ogham" /><div className="container inner-hero-content"><Reveal><div className="eyebrow eyebrow-muted"><span className="eyebrow-dot" /> {eyebrow}</div><h1>{title}</h1><p>{lead}</p></Reveal></div></section>{children}</main><SiteFooter /></>;
}
