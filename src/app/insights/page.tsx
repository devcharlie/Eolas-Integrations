import type { Metadata } from "next";
import { InnerLayout } from "@/components/inner-layout";
import { Reveal } from "@/components/reveal";

export const metadata: Metadata = { title: "Insights on Technology Modernisation", description: "Perspectives on legacy modernisation, systems integration, vendor strategy and building dependable business software." };

const articles = [
  ["LEGACY MODERNISATION", "Modernising a legacy application without disrupting the business", "A practical starting point for understanding dependencies, protecting business logic and planning incremental change."],
  ["SYSTEMS INTEGRATION", "When should you build an in-house solution instead of buying?", "A framework for evaluating vendor fit, total cost, operational ownership and the value of custom software."],
  ["REGULATED TECHNOLOGY", "Designing integrations with traceability and control in mind", "Why auditability, observability, access control and failure handling belong in integration design."]
];

export default function InsightsPage() {
  return <InnerLayout eyebrow="INSIGHTS / 04" title={<>Clear thinking for<br /><em>complex technology.</em></>} lead="Practical perspectives on modernisation, integration and the decisions that shape dependable business systems.">
    <section className="section-pad"><div className="container insight-list">{articles.map((a, i) => <Reveal className="insight-item" key={a[1]} delay={i * 80}><span>{a[0]} / 0{i + 1}</span><h2>{a[1]}</h2><p>{a[2]}</p><small>ARTICLE COMING SOON</small></Reveal>)}</div></section>
  </InnerLayout>;
}
