import type { Metadata } from "next";
import Link from "next/link";
// BadgeCheck is imported ahead of use: it belongs to the commented-out AWS certification
// entry in the credential list below, so uncommenting that entry needs no other change.
import { ArrowUpRight, BadgeCheck, Compass, GraduationCap, Layers3, Lightbulb, Users } from "lucide-react";
import { InnerLayout } from "@/components/inner-layout";
import { Reveal } from "@/components/reveal";
import { ThreadMark } from "@/components/thread-mark";

export const metadata: Metadata = { title: "About", description: "Eolas Integrations is an independent Vancouver technology consultancy with over ten years of engineering experience in legacy modernisation, systems integration and applied AI." };

export default function AboutPage() {
  return <InnerLayout eyebrow="ABOUT / 03" title={<>Knowledge built over time.<br /><em>Solutions built for what&rsquo;s next.</em></>} lead="Eolas is an independent technology consultancy founded on a simple idea: complex technology becomes more valuable when people, platforms and information work together.">
    <section className="section-pad"><div className="container about-layout"><Reveal><div className="eyebrow"><span className="eyebrow-dot" /> THE NAME</div><h2>Eolas &mdash; Irish for <em>knowledge.</em></h2><p className="body-large">The name reflects the value of understanding: the context behind a system, the people who depend on it and the information that connects an organisation.</p><p>Founded in Vancouver, British Columbia, Eolas brings an Irish perspective and a practical engineering mindset to technology challenges. Our focus is not technology for its own sake. It is building solutions that make complex environments clearer, more connected and easier to evolve.</p></Reveal><div className="about-art"><div className="about-art-grid" /><div className="about-art-core"><span>E</span><small>KNOWLEDGE / CONNECTION</small></div><ThreadMark /></div></div></section>

    <section className="section-pad experience-section">
      <div className="container experience-layout">
        <Reveal className="experience-intro">
          <div className="eyebrow"><span className="eyebrow-dot" /> EXPERIENCE &amp; CREDENTIALS</div>
          <h2>Over a decade of<br /><em>building and modernising.</em></h2>
          <p>More than ten years of professional software engineering, much of it spent on long-lived systems in demanding environments: the integrations that hold a business together, the applications nobody can afford to take offline, and the gradual work of moving both forward.</p>
          <p>Engagements are senior-led and often forward-deployed &mdash; working inside your team and your codebase rather than advising from a distance.</p>
        </Reveal>

        <Reveal className="experience-panel" delay={120}>
          <div className="experience-stat"><b>10+</b><small>YEARS OF PROFESSIONAL ENGINEERING</small></div>

          <ul className="credential-list">
            <li>
              <GraduationCap size={18} />
              <div>
                <h3>BSc in Computer Science</h3>
                <p>Formal grounding in systems, data structures and software engineering.</p>
              </div>
            </li>
            <li>
              <Layers3 size={18} />
              <div>
                <h3>Java and Spring Boot</h3>
                <p>Core technical depth across enterprise JVM services, APIs and data-intensive back ends.</p>
              </div>
            </li>
            <li>
              <Users size={18} />
              <div>
                <h3>Forward-deployed delivery</h3>
                <p>Embedded engineering alongside in-house teams, including applied AI and retrieval (RAG) work.</p>
              </div>
            </li>

            {/*
              AWS Solutions Architect &ndash; Associate: certification in progress.
              Remove this comment wrapper (the opening line above and the closing line
              below) once the exam is passed, and the entry will appear in the list.

            <li>
              <BadgeCheck size={18} />
              <div>
                <h3>AWS Certified Solutions Architect &ndash; Associate</h3>
                <p>Cloud architecture on AWS: well-architected design, networking, storage and security.</p>
              </div>
            </li>

            */}
          </ul>
        </Reveal>
      </div>
    </section>

    <section className="principles-section"><div className="container"><div className="eyebrow eyebrow-muted"><span className="eyebrow-dot" /> HOW WE THINK</div><div className="about-values"><Reveal><Compass /><h3>Understand first</h3><p>Start with the people, processes and technology already in place.</p></Reveal><Reveal delay={100}><Layers3 /><h3>Build with purpose</h3><p>Choose the simplest architecture that responsibly solves the real problem.</p></Reveal><Reveal delay={200}><Lightbulb /><h3>Leave things clearer</h3><p>Deliver maintainable solutions and knowledge that teams can build on.</p></Reveal></div></div></section>
    <section className="simple-cta"><div className="container simple-cta-inner"><h2>Let&rsquo;s understand your challenge.</h2><p>Start with a no-obligation conversation about your systems and goals.</p><Link className="button button-dark" href="/consultation">Book a free consultation <ArrowUpRight size={16} /></Link></div></section>
  </InnerLayout>;
}
