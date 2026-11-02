import type { Metadata } from "next";
import { InnerLayout } from "@/components/inner-layout";
import { BookingForm } from "@/components/booking-form";

export const metadata: Metadata = { title: "Book a Free Consultation | Eolas Integrations", description: "Request a complimentary 30-minute technology consultation with Eolas Integrations in Vancouver, BC. Your appointment is confirmed only after approval." };

export default function ConsultationPage() {
  return <InnerLayout eyebrow="LET'S TALK / 05" title={<>Start with a<br /><em>conversation.</em></>} lead="Tell us a little about the challenge. Request a complimentary 30-minute discovery conversation and we will confirm a suitable time by email.">
    <section className="section-pad booking-section"><div className="container booking-layout"><div className="booking-aside"><div className="eyebrow"><span className="eyebrow-dot" /> THE FIRST STEP</div><h2>Clarity before commitment.</h2><p>The initial conversation is a chance to understand your environment, the problem you&rsquo;re solving and whether Eolas is the right fit.</p><div className="booking-fact"><span>01</span><div><b>30 minutes</b><small>Complimentary discovery call</small></div></div><div className="booking-fact"><span>02</span><div><b>Online meeting</b><small>Meeting details sent after approval</small></div></div><div className="booking-fact"><span>03</span><div><b>No obligation</b><small>A useful first conversation, either way</small></div></div><div className="pending-note">Your selected time is a request, not a confirmed booking. We&rsquo;ll email you after reviewing availability.</div></div><BookingForm /></div></section>
  </InnerLayout>;
}
