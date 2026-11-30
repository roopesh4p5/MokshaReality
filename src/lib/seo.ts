import { BRAND } from "./constants";

export function buildOrganizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    name: BRAND.name,
    alternateName: "Moksha Realty Bangalore",
    description:
      "Bengaluru's advisor-led luxury real estate discovery platform for RERA-verified apartments, pre-launch projects, gated villas, residential plots, home loans, and turnkey interiors.",
    url: BRAND.siteUrl,
    telephone: BRAND.phoneDisplay,
    email: BRAND.email,
    priceRange: "₹90 Lakhs - ₹8 Cr+",
    address: {
      "@type": "PostalAddress",
      streetAddress: "16/1 SK Nilaya, 21st Cross, Kanakanagara",
      addressLocality: "Bengaluru",
      addressRegion: "Karnataka",
      postalCode: "560032",
      addressCountry: "IN",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: 13.0285,
      longitude: 77.5968,
    },
    areaServed: [
      { "@type": "City", name: "Bengaluru" },
      { "@type": "City", name: "Bangalore" },
      { "@type": "Place", name: "Whitefield, Bengaluru" },
      { "@type": "Place", name: "Sarjapur Road, Bengaluru" },
      { "@type": "Place", name: "Hebbal, Bengaluru" },
      { "@type": "Place", name: "Devanahalli, Bengaluru" },
      { "@type": "Place", name: "Kanakapura Road, Bengaluru" },
      { "@type": "Place", name: "Electronic City, Bengaluru" },
      { "@type": "Place", name: "Yelahanka, Bengaluru" },
      { "@type": "Place", name: "Thanisandra, Bengaluru" },
    ],
    founder: {
      "@type": "Person",
      name: BRAND.advisorName,
      jobTitle: BRAND.advisorTitle,
    },
    identifier: {
      "@type": "PropertyValue",
      name: "Karnataka Agent RERA Registration",
      value: BRAND.agentRera,
    },
  };
}

export function buildBreadcrumbJsonLd(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.url.startsWith("http") ? item.url : `${BRAND.siteUrl}${item.url}`,
    })),
  };
}

export function buildFaqJsonLd(faqs: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}
