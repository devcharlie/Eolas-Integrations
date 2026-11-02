import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Compass, Layers3, Lightbulb } from "lucide-react";
import { InnerLayout } from "@/components/inner-layout";
import { Reveal } from "@/components/reveal";
import { ThreadMark } from "@/components/thread-mark";

export const metadata: Metadata = { title: "About | Eolas Integrations", description: "Learn about Eolas Integrations, an independent Vancouver technology consultancy focused on practical modernisation and systems integration." };

export default function AboutPage() {
  return <InnerLayout eyebrow="ABOUT / 03" title={<>Knowledge built over time.<br /><em>Solutions built for what&rsquo;s next.</em></>} lead="Eolas is an independent technology consultancy founded on a simple idea: complex technology becomes more valuable when people, platforms and information work together.">
    <section className="section-pad"><div className="container about-layout"><Reveal><div className="eyebrow"><span className="eyebrow-dot" /> THE NAME</div><h2>Eolas &mdash; Irish for <em>knowledge.</em></h2><p className="body-large">The name reflects the value of understanding: the context behind a system, the people who depend on it and the information that connects an organisation.</p><p>Founded in Vancouver, British Columbia, Eolas brings an Irish perspective and a practical engineering mindset to technology challenges. Our focus is not technology for its own sake. It is building solutions that make complex environments clearer, more connected and easier to evolve.</p></Reveal><div className="about-art"><div className="about-art-grid" /><div className="about-art-core"><span>E</span><small>KNOWLEDGE / CONNECTION</small></div><ThreadMark /></div></div></section>
    <section className="principles-section"><div className="container"><div className="eyebrow eyebrow-muted"><span className="eyebrow-dot" /> HOW WE THINK</div><div className="about-values"><Reveal><Compass /><h3>Understand first</h3><p>Start with the people, processes and technology already in place.</p></Reveal><Reveal delay={100}><Layers3 /><h3>Build with purpose</h3><p>Choose the simplest architecture that responsibly solves the real problem.</p></Reveal><Reveal delay={200}><Lightbulb /><h3>Leave things clearer</h3><p>Deliver maintainable solutions and knowledge that teams can build on.</p></Reveal></div></div></section>
    <section className="simple-cta"><div className="container simple-cta-inner"><h2>Let&rsquo;s understand your challenge.</h2><p>Start with a no-obligation conversation about your systems and goals.</p><Link className="button button-dark" href="/consultation">Book a free consultation <ArrowUpRight size={16} /></Link></div></section>
  </InnerLayout>;
}
