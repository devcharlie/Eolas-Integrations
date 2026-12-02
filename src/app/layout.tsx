import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://eolasintegrations.com"),
  title: {
    default: "Eolas Integrations | Legacy Modernisation & Systems Integration",
    template: "%s | Eolas Integrations"
  },
  description: "Vancouver-based technology consulting for complex and regulated businesses. Legacy modernisation, enterprise integrations and bespoke software solutions.",
  applicationName: "Eolas Integrations",
  icons: { icon: "/favicon.svg" },
  openGraph: {
    type: "website",
    siteName: "Eolas Integrations",
    title: "Eolas Integrations | Complex systems. Clear solutions.",
    description: "Technology consulting for businesses where reliability, security and operational continuity matter.",
    url: "https://eolasintegrations.com"
  },
  twitter: {
    card: "summary_large_image",
    title: "Eolas Integrations",
    description: "Complex systems. Clear solutions."
  },
  robots: { index: true, follow: true }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#101c2b"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: "Eolas Integrations",
    description: "Technology consulting specialising in legacy modernisation, enterprise integration and bespoke software.",
    areaServed: ["Vancouver, British Columbia", "Canada"],
    address: { "@type": "PostalAddress", addressLocality: "Vancouver", addressRegion: "BC", addressCountry: "CA" },
    url: "https://eolasintegrations.com",
    priceRange: "$$"
  };

  return (
    <html lang="en" data-scroll-behavior="smooth">
      <head>
        {/*
          Runs before paint and opts the page into the hidden-then-revealed state. The CSS
          only hides .reveal under this class, so if scripting is unavailable the content
          renders plainly instead of staying at opacity 0 with nothing to reveal it.
        */}
        <script
          dangerouslySetInnerHTML={{
            __html: `document.documentElement.classList.add("js-reveal")`
          }}
        />
      </head>
      <body>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </body>
    </html>
  );
}
