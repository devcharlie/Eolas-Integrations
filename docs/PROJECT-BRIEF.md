# Eolas Integrations — Project Brief

> Converted from the ChatGPT planning conversation (`Chat with chagpt.txt`).
> This is the authoritative source for positioning, design and scope decisions.

---

## 1. Business

| Field | Value |
|---|---|
| Company | **Eolas Integrations** |
| Meaning | *Eolas* — Irish for "knowledge" / "information" |
| Location | Vancouver, British Columbia, Canada |
| Founder | Cathal O'Donnell (Irish, based in BC) |
| Domain | `eolasintegrations.com` (Cloudflare-managed) |
| Tagline | **Complex systems. Clear solutions.** |
| Alt tagline | Connecting legacy technology with what's next. |

Positioning: a premium, understated Vancouver technology consultancy with an Irish-founded
identity, specialising in difficult technology problems for businesses that cannot afford
unreliable systems. Not a general IT support shop, not a software product company.

Predecessor: a Wix site branded *Automatek*. Deliberately replaced — the name read as an
automation product, the About page imagery was too artistic for IT consulting, and there was
no consultation booking journey.

### Experience and credentials (About page)

Stated on the About page as a dedicated section:

- **10+ years** of professional software engineering.
- **BSc in Computer Science.** The institution is not yet named on the site &mdash; add it when confirmed.
- **Java and Spring Boot** as core technical depth.
- **Forward-deployed delivery**, including applied AI and retrieval (RAG) work.

**AWS Certified Solutions Architect &ndash; Associate is present but commented out** in
`src/app/about/page.tsx`, because the exam is not yet passed. Remove the `{/* ... */}` wrapper
around that `<li>` once it is. The `BadgeCheck` icon it uses is already imported, so no other
change is needed. Nothing about the certification is rendered or indexed while it stays
commented.

### Presentation
Small specialist consultancy, senior-led delivery. Irish heritage is a **discovery**, not a
headline — no traditional Irish green as a primary colour, no shamrock novelty.

---

## 2. Target market

Primary: **financial services and highly regulated industries.** Secondary: established
enterprises with long-lived systems.

| Sector | Angle |
|---|---|
| Financial services | Platforms, data flows and operational systems supporting critical business processes |
| Regulated environments | Controls, audit trails, security and governance designed in from the start |
| Established enterprises | Long-lived technology meeting new business requirements |

**Constraint:** regulated-industry experience is positioned as strength in designing for
security, auditability, traceability and operational controls. **Do not claim certifications
or compliance guarantees.**

---

## 3. Services

| Service | What it communicates |
|---|---|
| Legacy modernisation | Upgrade ageing applications without unnecessary disruption |
| Systems integration | Connect internal apps, databases, vendor products and external systems |
| Bespoke software | Build in-house solutions tailored to real business workflows |
| Vendor replacement | Reduce dependency on expensive third-party platforms |
| Application performance | Improve reliability, maintainability and scalability |
| Technology advisory | Plan technology transitions and architectural decisions |
| Applied AI and retrieval (RAG) | Retrieval-augmented generation over internal knowledge, grounded and citable |
| Forward-deployed engineering | An embedded engineer inside the client's team, codebase and environment |

Shipped as six top-level service blocks: legacy modernisation, enterprise systems
integration, bespoke in-house solutions, technology advisory, applied AI and retrieval
(RAG), and forward-deployed engineering.

**Forward-deployed engineering** is the engagement model as well as a service: engagements
are senior-led and embedded in the client's team rather than delivered as outside advice.
The term appears on the home page, the services page and the About page.

**Applied AI / RAG** covers retrieval over internal documents and systems: ingestion,
chunking, embeddings, vector and hybrid search, grounded answers with citations,
evaluation, and the guardrails, access control and audit logging that regulated buyers
need. Pitched as traceable retrieval, never as an autonomous decision-maker.

---

## 4. Visual direction — "Atlantic Precision" (confirmed)

Chosen over *A — dark technical precision* (Linear-inspired) and *B — light financial
confidence* (Ramp-inspired). Atlantic Precision combines both.

- Dark navy hero section
- Warm off-white content sections
- Muted teal highlights
- Fine technical illustrations, architectural grids
- Elegant typography
- Ogham-inspired linework woven into backgrounds

Design principle: **Quiet confidence. Technical precision. Subtle movement. Irish heritage
hidden in the details.**

### Palette

| Token | Hex | Role |
|---|---|---|
| Midnight | `#101C2B` | Hero, dark sections, footer base |
| Atlantic | `#19354A` | CTA band, secondary dark |
| Teal | `#579C9A` | Accent, nodes, focus states |
| Teal light | `#8CCBC2` | Ogham strokes, italic display text |
| Stone | `#E9E7E0` | Light section alternate |
| Ivory / Paper | `#FAFAF7` / `#F5F4EF` | Body background |

### Typography
Modern sans-serif display (Geist or Inter class) with a serif italic for emphasis words, plus
a mono-ish treatment for small technical labels/eyebrows. Current build uses system
sans + Georgia serif italics to avoid webfont cost; swap in Geist/Inter if desired.

### Irish / Ogham influence — **very subtle**
Straight stem with straight perpendicular strokes. Explicit instruction from the client:
*"They should be straight ogham marks and not bent to the point of not being recognisable
ogham."* No Celtic knots. The motif is decorative — **not** presented as literal Irish text
or a historically accurate inscription.

### Hero imagery
Abstract architectural / interconnected systems. CSS + SVG only — no stock photography of
people, no video backgrounds.

---

## 5. Signature animation — "The Eolas Thread"

A continuous fine Ogham-inspired line travelling through the site as the visitor scrolls.

1. **01 / KNOWLEDGE** — a single line begins.
2. **02 / CONNECTION** — lines connect into a system.
3. **03 / INTEGRATION** — knowledge becomes connected technology.

Nodes align with the services: legacy systems, integration, bespoke solutions. At the
consultation section the line resolves into a connected-node symbol.

Animation intensity: **fluid and noticeable, but elegant.**

| Interaction | Behaviour |
|---|---|
| Hero headline | Smooth reveal with blur-out, once on entry |
| Section headings | Gentle upward fade, staggered |
| Service cards | Subtle depth + border illumination on hover |
| Architecture diagram | Lines draw between connected components |
| Navigation | Understated background transition on scroll |
| Page transitions | Short cross-fade |
| Booking button | Subtle animated teal highlight |

---

## 6. Performance requirements

Performance is a design requirement, not a nice-to-have. Target: excellent Core Web Vitals.

- No autoplay video backgrounds
- No heavy animation libraries
- CSS `transform` / `opacity` only for scroll animation; `IntersectionObserver` over scroll handlers
- AVIF/WebP with responsive sizing
- Self-hosted or optimally loaded fonts
- Lazy-loaded below-fold images
- Server-rendered SEO content, Server Components by default
- Minimal client-side JS
- Edge caching for static assets
- `prefers-reduced-motion` support

---

## 7. Site structure

| Route | Purpose |
|---|---|
| `/` | Positioning and conversion |
| `/services` | Technical capabilities |
| `/industries` | Financial services, regulated environments, enterprises |
| `/about` | Background and Irish-founded story |
| `/insights` | Technical articles for SEO |
| `/consultation` | Booking request form |
| `/manage` | Private owner dashboard for approving requests |

Booking is reachable from the main navigation on every page.

---

## 8. Booking workflow — approval-gated (deliberate)

The core decision: **a request is never a confirmed meeting until the owner approves it.**

1. Visitor selects a date and preferred time (Pacific Time windows).
2. Visitor submits name, business email, company, industry, short description.
3. Request is stored in Cloudflare D1 with status `pending`.
4. Owner receives a notification email with the details.
5. Visitor receives an acknowledgement that explicitly says **pending, not confirmed**.
6. Owner approves or declines via the private admin API / `/manage`.
7. **Only on approval** does the visitor receive a confirmation plus an `.ics` invitation.

Approval checks for overlap with already-approved appointments.

Offered windows are **requestable windows, not live calendar availability**: weekdays
09:00–12:00 and 13:00–16:00 Pacific. A real availability engine reading a private calendar is
a later iteration.

### Calendar integration
- Gmail receives owner notifications via Resend.
- Google Calendar can subscribe to a private read-only iCalendar feed of approved meetings:
  `https://eolasintegrations.com/api/calendar/<ICS_FEED_TOKEN>` → Google Calendar →
  *Other calendars → From URL*.
- No Gmail/Google OAuth is connected. Standard ICS only. Subscribed feeds refresh on Google's
  schedule — not an instant two-way sync.
- The feed token is a secret. Never put it in frontend code.

### Anti-spam
Hidden honeypot field (`website`); filled → silently accepted and discarded.

---

## 9. SEO

Target specialist intent, not generic "IT support Vancouver".

Keyword themes: financial services technology consulting · legacy application modernisation ·
enterprise software integration · custom software development Vancouver · third-party
software replacement · IT consulting for regulated industries · financial systems
modernisation Canada.

| Page | Title |
|---|---|
| Home | Eolas Integrations | Legacy Modernisation & Systems Integration |
| About | About \| Eolas Integrations |
| Services | Services \| Legacy Modernisation & Systems Integration |
| Industries | Industries \| Financial Services & Regulated Businesses |
| Insights | Insights \| Technology Modernisation |
| Consultation | Book a Free Consultation \| Eolas Integrations |

Home meta description: *IT consulting in Vancouver, BC. Specialising in legacy system
modernisation, enterprise integrations and bespoke software for complex and regulated
businesses.*

Also implement: Google Search Console + Analytics, Google Business Profile if eligible, proper
H1/H2 hierarchy, descriptive alt text, `ProfessionalService` JSON-LD, XML sitemap, individual
service pages with genuine content, technical articles.

### Planned articles
1. Modernising a legacy application without disrupting the business.
2. When should you build an in-house solution instead of buying?
3. Designing integrations with traceability and control in mind.
4. Modernising financial systems: balancing security, reliability and cost.

---

## 10. Technical stack

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router) + React + TypeScript |
| Styling | Tailwind CSS v4 + hand-written CSS in `globals.css` |
| Hosting | Cloudflare Workers via **OpenNext** (`@opennextjs/cloudflare`) |
| Database | Cloudflare D1 (`eolas-bookings`) |
| Email | Resend (transactional) |
| DNS / CDN | Cloudflare |
| Analytics | Cloudflare Web Analytics |

**Adapter note:** Cloudflare's current docs recommend `vinext` for brand-new Next.js-on-Workers
projects, but vinext is beta. OpenNext was explicitly chosen and remains supported. Re-check
before any future adapter upgrade:
<https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/>

### Hosting options considered

| | Wix | Cloudflare Workers | DigitalOcean |
|---|---|---|---|
| Setup | Very easy | Developer-led | Developer-led |
| Design freedom | Good | Excellent | Excellent |
| Booking | Built in | Custom | Custom |
| Email | Built in | Integration | Integration |
| SEO ceiling | Good | Excellent | Excellent |
| Backend | Limited | Workers/functions | Full backend |

Cloudflare chosen: full design control, edge performance, D1 for bookings, and it already
holds the DNS.

---

## 11. Secrets and configuration

Non-secret, in `wrangler.toml` `[vars]`: `SITE_URL`, `BUSINESS_TIME_ZONE`.

Secrets, via `wrangler secret put`:

| Secret | Purpose |
|---|---|
| `RESEND_API_KEY` | Transactional email |
| `BOOKING_NOTIFICATION_EMAIL` | Inbox receiving requests |
| `BOOKING_FROM_EMAIL` | Verified Resend sender |
| `BOOKING_ADMIN_TOKEN` | Protects the admin API and `/manage` |
| `ICS_FEED_TOKEN` | Protects the read-only calendar feed |

Generate tokens with `openssl rand -hex 32`. Use different values for the two tokens.

---

## 12. Naming history

Rejected: Automatek (sounds like an automation product). Considered: Atlantic Bridge Systems,
Westward Systems, O'Donnell Technology Advisory, Cairn Systems Advisory, Northshore Technology
Partners, Liffey Technology Group, Atlantic Systems Consulting.

**Chosen: Eolas Integrations.** Before public launch, confirm trademark and BC Registry name
approval — BC takes up to three ranked names and approval is not implied by domain
availability.

---

## 13. Outstanding before public launch

- [ ] Resend account + verified sending domain, DNS records configured
- [ ] Set the five production secrets
- [ ] Test pending / approval / decline email flows end to end
- [ ] Test the `.ics` attachment and the private calendar feed in Google Calendar
- [ ] Real contact email on the site
- [ ] Privacy policy page
- [ ] Founder portrait on About (optional — current design is deliberately abstract)
- [ ] Google Search Console, submit sitemap
- [ ] BC Registry name + trademark confirmation
- [ ] Publish the first two technical articles
