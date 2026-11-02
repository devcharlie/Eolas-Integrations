import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, BrainCircuit, Code2, Database, Network, ShieldCheck, Users } from "lucide-react";
import { InnerLayout } from "@/components/inner-layout";
import { Reveal } from "@/components/reveal";

export const metadata: Metadata = { title: "Services: Legacy Modernisation & Systems Integration", description: "Legacy application modernisation, enterprise systems integration, bespoke software, applied AI and retrieval-augmented generation (RAG), and forward-deployed engineering for complex businesses." };

const items = [
  [Database, "Legacy application modernisation", "Understand and improve long-lived systems while protecting the business processes, data and institutional knowledge they contain.", ["Application assessment and technical discovery", "Incremental modernisation strategies", "Database and platform upgrades", "Maintainability and performance improvements"]],
  [Network, "Enterprise systems integration", "Connect internal applications, third-party platforms and data sources with reliable, observable integration patterns.", ["API design and implementation", "Vendor and internal platform integration", "Data synchronisation and workflow automation", "Integration monitoring and error handling"]],
  [Code2, "Bespoke in-house solutions", "Build fit-for-purpose software where vendor products are too rigid, costly or poorly aligned with your operational requirements.", ["Internal business applications", "Workflow and operational tooling", "Vendor replacement assessments", "Custom portals and data interfaces"]],
  [ShieldCheck, "Technology advisory", "Make informed decisions about architecture, vendor dependencies, technical risk and the roadmap for your technology estate.", ["Architecture reviews", "Technical due diligence", "Modernisation roadmaps", "Security and operational considerations"]],
  [BrainCircuit, "Applied AI and retrieval (RAG)", "Make the knowledge already held in your documents, tickets and systems usable, with retrieval-augmented generation designed for environments where an answer has to be traceable to its source.", ["Retrieval-augmented generation over internal knowledge", "Document ingestion, chunking and embedding pipelines", "Vector search and hybrid retrieval", "Grounded answers with citations and evaluation", "Guardrails, access control and audit logging"]],
  [Users, "Forward-deployed engineering", "A forward-deployed engineer embedded with your team: working in your codebase and your environment, turning requirements into running software without the usual handover gap.", ["Embedded delivery alongside in-house teams", "Rapid prototyping against real systems and data", "Direct iteration with the people who use the system", "Knowledge transfer so your team can maintain it"]]
] as const;

export default function ServicesPage() {
  return <InnerLayout eyebrow="CAPABILITIES / 01" title={<>Engineering the connections<br /><em>that move you forward.</em></>} lead="Specialist technology services for organisations navigating legacy platforms, complex integrations and important operational systems.">
    <section className="section-pad"><div className="container detail-list">{items.map(([Icon, title, text, bullets], i) => <Reveal key={title} className="detail-row" delay={i * 70}><div className="detail-icon"><Icon size={24} /></div><div className="detail-content"><span className="detail-index">0{i + 1} / SERVICE</span><h2>{title}</h2><p>{text}</p><ul>{bullets.map(b => <li key={b}>{b}</li>)}</ul></div></Reveal>)}</div></section>
    <section className="simple-cta"><div className="container simple-cta-inner"><h2>Not sure where to start?</h2><p>We can help you frame the challenge before deciding on a solution.</p><Link className="button button-dark" href="/consultation">Talk through your project <ArrowUpRight size={16} /></Link></div></section>
  </InnerLayout>;
}
