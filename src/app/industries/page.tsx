import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Landmark, ShieldCheck, Building2 } from "lucide-react";
import { InnerLayout } from "@/components/inner-layout";
import { Reveal } from "@/components/reveal";

export const metadata: Metadata = { title: "Industries | Financial Services & Regulated Businesses", description: "Technology consulting for financial services, regulated environments and established businesses with complex systems." };

export default function IndustriesPage() {
  const sectors = [
    { icon: Landmark, title: "Financial services", text: "Technology that supports essential financial operations needs to be dependable, explainable and carefully evolved. We help connect systems, modernise applications and improve the flow of business-critical information." },
    { icon: ShieldCheck, title: "Regulated environments", text: "We understand the importance of designing with security, traceability, auditability, access control and operational resilience in mind. Controls should be part of the solution from the beginning." },
    { icon: Building2, title: "Established enterprises", text: "Long-lived systems often contain valuable business logic and knowledge. We help organisations extend, integrate and modernise existing technology without assuming that everything needs to be replaced." }
  ];
  return <InnerLayout eyebrow="INDUSTRIES / 02" title={<>Built for environments<br /><em>where details matter.</em></>} lead="We work with organisations where systems are interconnected, operational continuity matters and technology decisions have consequences.">
    <section className="section-pad"><div className="container sector-grid">{sectors.map((s, i) => { const Icon = s.icon; return <Reveal key={s.title} className="sector-card" delay={i * 90}><Icon size={26} /><span>0{i + 1} / SECTOR</span><h2>{s.title}</h2><p>{s.text}</p></Reveal>; })}</div></section>
    <section className="simple-cta"><div className="container simple-cta-inner"><h2>Your environment is unique.</h2><p>Let&rsquo;s discuss the systems, controls and constraints that shape your project.</p><Link className="button button-dark" href="/consultation">Request a consultation <ArrowUpRight size={16} /></Link></div></section>
  </InnerLayout>;
}
