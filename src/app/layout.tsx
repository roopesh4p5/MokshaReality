import type { Metadata } from "next";
import "./globals.css";
import { BRAND } from "@/lib/constants";
import { buildOrganizationJsonLd, buildWebSiteJsonLd } from "@/lib/seo";
import { UserPreferencesProvider } from "@/components/UserPreferencesProvider";
import { DialogProvider } from "@/components/DialogProvider";
import { ToastProvider } from "@/components/ToastProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { FloatingConcierge } from "@/components/FloatingConcierge";

export const metadata: Metadata = {
  metadataBase: new URL(BRAND.siteUrl),
  title: {
    default: `${BRAND.name} | Flats, Villas & Upcoming Projects in Bengaluru (Bangalore)`,
    template: `%s | ${BRAND.name} Bengaluru`,
  },
  description:
    "Discover RERA-verified apartments, luxury villas, residential plots, and pre-launch projects in Bangalore (Whitefield, Sarjapur Road, Hebbal, Devanahalli, Kanakapura Road) with Principal Realtor Neelima Gupta.",
  keywords: [
    "Moksha Realty",
    "Moksha Realty Bangalore",
    "Neelima Gupta Realtor",
    "flats for sale in Bangalore",
    "luxury apartments Bengaluru",
    "upcoming projects in Bangalore",
    "pre launch projects Whitefield",
    "apartments in Sarjapur Road",
    "villas in Devanahalli",
    "apartments in Hebbal",
    "plots in Kanakapura Road",
    "RERA verified projects Bangalore",
    "NRI real estate advisor Bengaluru",
  ],
  authors: [{ name: BRAND.advisorName, url: `${BRAND.siteUrl}/about` }],
  creator: BRAND.name,
  publisher: BRAND.name,
  category: "Real Estate",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  other: {
    "geo.region": "IN-KA",
    "geo.placename": "Bengaluru",
    "geo.position": "13.0285;77.5968",
    ICBM: "13.0285, 77.5968",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: BRAND.siteUrl,
    siteName: BRAND.name,
    title: `${BRAND.name} Bengaluru — ${BRAND.tagline}`,
    description:
      "Advisor-led Bangalore real estate discovery. Explore Karnataka RERA verified flats, villas, plots & pre-launch launches with Neelima Gupta.",
    images: [
      {
        url: "/images/hero-luxury-residence.jpg",
        width: 1600,
        height: 900,
        alt: "Moksha Realty Luxury Residences in Bengaluru",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND.name} Bengaluru | ${BRAND.tagline}`,
    description:
      "Curated upcoming & luxury real estate in Bangalore with Neelima Gupta.",
    images: ["/images/hero-luxury-residence.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const orgJsonLd = buildOrganizationJsonLd();
  const webSiteJsonLd = buildWebSiteJsonLd();

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#1A1A1F] antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify([orgJsonLd, webSiteJsonLd]) }}
        />
        <ToastProvider>
          <UserPreferencesProvider>
            <DialogProvider>
              <Navbar />
              <main className="flex-1">{children}</main>
              <Footer />
              <FloatingConcierge />
            </DialogProvider>
          </UserPreferencesProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
