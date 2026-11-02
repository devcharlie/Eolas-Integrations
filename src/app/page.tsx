import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, BrainCircuit, Check, Code2, Database, Network, ShieldCheck, Users } from "lucide-react";
import { Reveal } from "@/components/reveal";
import { ThreadMark } from "@/components/thread-mark";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const services = [
  { n: "01", icon: Database, title: "Legacy modernisation", text: "Move critical applications forward without losing the business knowledge, controls or operational continuity built into them." },
  { n: "02", icon: Network, title: "Systems integration", text: "Connect internal platforms, vendor products, data sources and operational workflows into a coherent technology ecosystem." },
  { n: "03", icon: Code2, title: "Bespoke software", text: "Build in-house applications around the way your organisation actually works — not the constraints of an off-the-shelf product." },
  { n: "04", icon: ShieldCheck, title: "Technology advisory", text: "Make considered decisions about architecture, vendor dependencies, technical risk and the next stage of your technology estate." },
  { n: "05", icon: BrainCircuit, title: "Applied AI and retrieval", text: "Put retrieval-augmented generation (RAG) to work over your own documents and data, with grounded answers, cited sources and controls you can audit." },
  { n: "06", icon: Users, title: "Forward-deployed engineering", text: "A forward-deployed engineer working inside your team, in your environment — shortening the distance between a requirement and something running in production." }
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="hero">
          <div className="hero-grid" aria-hidden="true" />
          <div className="hero-orbit orbit-one" aria-hidden="true" />
          <div className="hero-orbit orbit-two" aria-hidden="true" />
          <div className="hero-architecture" aria-hidden="true">
            <div className="arch-line arch-line-a" /><div className="arch-line arch-line-b" />
            <div className="arch-node node-a" /><div className="arch-node node-b" /><div className="arch-node node-c" />
            <div className="arch-core"><span>E</span><i /></div>
            <div className="arch-label label-a">LEGACY SYSTEMS</div>
            <div className="arch-label label-b">INTEGRATION LAYER</div>
            <div className="arch-label label-c">MODERN PLATFORMS</div>
            <ThreadMark className="hero-ogham" />
          </div>
          <div className="container hero-inner">
            <div className="hero-copy">
              <div className="eyebrow hero-eyebrow"><span className="eyebrow-dot" /> INDEPENDENT TECHNOLOGY CONSULTING <span className="eyebrow-rule" /></div>
              <h1 className="hero-title"><span>Complex systems.</span><br /><em>Clear solutions.</em></h1>
              <p className="hero-lede">Modernising critical technology and connecting the systems businesses depend on.</p>
              <p className="hero-sub">Eolas helps organisations navigate legacy platforms, complex integrations and bespoke software — with a focus on reliability, clarity and long-term value.</p>
              <div className="hero-actions">
                <Link className="button button-light" href="/consultation">Book a free consultation <ArrowUpRight size={16} /></Link>
                <Link className="text-link text-link-light" href="/services">Explore capabilities <ArrowDownRight size={16} /></Link>
              </div>
              <div className="hero-footnote"><span>VANCOUVER, BC</span><span className="footnote-separator" /><span>WORKING ACROSS CANADA</span></div>
            </div>
          </div>
          <div className="hero-bottom-line"><span>01 / INTRODUCTION</span><span>KNOWLEDGE, CONNECTED</span><span>SCROLL TO EXPLORE &darr;</span></div>
        </section>

        <section className="intro-section section-pad">
          <div className="container intro-layout">
            <Reveal><div className="eyebrow"><span className="eyebrow-dot" /> THE EOLAS APPROACH</div></Reveal>
            <Reveal className="intro-main" delay={100}>
              <h2>Technology should move your business forward — <span>not hold it back.</span></h2>
              <p>Important systems rarely get replaced in a clean slate environment. They carry years of process, data and institutional knowledge. We help make the next step practical: understand what exists, connect what matters, and modernise with purpose.</p>
              <p>We work as a forward-deployed engineer alongside your own team — embedded in your environment, your constraints and your release process, rather than delivering a document from the outside.</p>
              <Link className="text-link" href="/about">Get to know Eolas <ArrowUpRight size={16} /></Link>
            </Reveal>
            <ThreadMark className="intro-mark" />
          </div>
        </section>

        <section className="services-section section-pad">
          <div className="container">
            <Reveal className="section-heading-row">
              <div><div className="eyebrow"><span className="eyebrow-dot" /> WHAT WE DO</div><h2>Make complex technology<br /><span>work as one.</span></h2></div>
              <p>Specialist thinking for organisations with established systems, demanding environments and real operational constraints.</p>
            </Reveal>
            <div className="service-grid">
              {services.map((service, index) => {
                const Icon = service.icon;
                return <Reveal key={service.n} delay={index * 90} className="service-card">
                  <div className="service-card-top"><span>{service.n}</span><Icon size={22} strokeWidth={1.4} /></div>
                  <h3>{service.title}</h3><p>{service.text}</p>
                  <span className="service-arrow"><ArrowUpRight size={18} /></span>
                </Reveal>;
              })}
            </div>
          </div>
        </section>

        <section className="principles-section">
          <div className="container principles-layout">
            <Reveal><div className="eyebrow eyebrow-muted"><span className="eyebrow-dot" /> BUILT FOR COMPLEXITY</div><h2>Practical engineering.<br /><span>Thoughtful decisions.</span></h2></Reveal>
            <div className="principle-list">
              {[
                ["01", "Respect what already works", "Modernisation starts with understanding the systems and processes your organisation relies on."],
                ["02", "Design for the environment", "Security, traceability, auditability and operational resilience are design considerations — not afterthoughts."],
                ["03", "Connect before replacing", "The right integration can unlock value quickly while creating a sensible path for longer-term change."]
              ].map((item, i) => <Reveal key={item[0]} delay={i * 100} className="principle-item"><span>{item[0]}</span><div><h3>{item[1]}</h3><p>{item[2]}</p></div></Reveal>)}
            </div>
            <ThreadMark className="principles-mark" />
          </div>
        </section>

        <section className="industries-section section-pad">
          <div className="container industries-layout">
            <Reveal><div className="eyebrow"><span className="eyebrow-dot" /> WHERE WE HELP</div><h2>For businesses where<br /><span>the details matter.</span></h2><p className="industries-lede">Experience shaped by complex systems and environments where reliability, accountability and continuity are essential.</p></Reveal>
            <Reveal className="industry-panel" delay={120}>
              <div className="industry-row"><span>01</span><div><h3>Financial services</h3><p>Platforms, data flows and operational systems that support critical business processes.</p></div><ArrowUpRight size={18} /></div>
              <div className="industry-row"><span>02</span><div><h3>Highly regulated environments</h3><p>Solutions designed with controls, audit trails, security and governance in mind.</p></div><ArrowUpRight size={18} /></div>
              <div className="industry-row"><span>03</span><div><h3>Established enterprises</h3><p>Organisations balancing long-lived technology with new business requirements.</p></div><ArrowUpRight size={18} /></div>
              <div className="industry-note"><Check size={15} /> Senior-led, pragmatic delivery</div>
            </Reveal>
          </div>
        </section>

        <section className="cta-section">
          <div className="cta-pattern" aria-hidden="true"><ThreadMark /></div>
          <div className="container cta-inner">
            <Reveal><div className="eyebrow eyebrow-muted"><span className="eyebrow-dot" /> START A CONVERSATION</div><h2>Have a complex system<br />or integration challenge?</h2><p>Let&rsquo;s talk through what you&rsquo;re trying to achieve. Start with a complimentary 30-minute discovery conversation.</p><Link className="button button-light" href="/consultation">Request a consultation <ArrowUpRight size={16} /></Link></Reveal>
            <div className="cta-aside"><span>KNOWLEDGE</span><i /><span>CONNECTED</span><small>EOLAS / 01</small></div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
