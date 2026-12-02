import type { Metadata } from "next";
import { BRAND } from "./constants";

const DEFAULT_OG_IMAGE = "/images/hero-luxury-residence.jpg";

export function toAbsoluteUrl(pathOrUrl: string): string {
  return pathOrUrl.startsWith("http") ? pathOrUrl : `${BRAND.siteUrl}${pathOrUrl}`;
}

export interface PageMetadataOptions {
  title: string;
  description: string;
  path: string;
  image?: string;
  imageAlt?: string;
  type?: "website" | "article";
  keywords?: string[];
}

/**
 * Builds consistent Next.js Metadata (canonical, OpenGraph, and Twitter card)
 * across public pages so shared links and search snippets stay aligned.
 */
export function buildPageMetadata({
  title,
  description,
  path,
  image = DEFAULT_OG_IMAGE,
  imageAlt = `${BRAND.name} — Bengaluru Luxury Real Estate`,
  type = "website",
  keywords,
}: PageMetadataOptions): Metadata {
  const url = toAbsoluteUrl(path);
  const absoluteImage = toAbsoluteUrl(image);

  return {
    title,
    description,
    ...(keywords ? { keywords } : {}),
    alternates: { canonical: path },
    openGraph: {
      type,
      locale: "en_IN",
      url,
      siteName: BRAND.name,
      title,
      description,
      images: [
        {
          url: absoluteImage,
          width: 1600,
          height: 900,
          alt: imageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [absoluteImage],
    },
  };
}

export function buildOrganizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    "@id": `${BRAND.siteUrl}/#organization`,
    name: BRAND.name,
    alternateName: ["Moksha Realty Bangalore", "Moksha Realty Bengaluru", BRAND.previousName],
    description:
      "Bengaluru's advisor-led luxury real estate discovery platform for RERA-verified apartments, pre-launch projects, gated villas, residential plots, home loans, and turnkey interiors.",
    url: BRAND.siteUrl,
    logo: toAbsoluteUrl(DEFAULT_OG_IMAGE),
    image: toAbsoluteUrl(DEFAULT_OG_IMAGE),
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
    contactPoint: {
      "@type": "ContactPoint",
      telephone: BRAND.phoneDisplay,
      email: BRAND.email,
      contactType: "sales",
      areaServed: "IN",
      availableLanguage: ["English", "Hindi", "Kannada"],
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ],
        opens: "09:30",
        closes: "19:30",
      },
    ],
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
    knowsAbout: [
      "Bengaluru Luxury Real Estate",
      "Karnataka RERA Verification",
      "Pre-Launch Apartments in Bangalore",
      "Gated Villas in North Bengaluru",
      "NRI Real Estate Advisory India",
      "Home Loans and Turnkey Interiors",
    ],
    founder: {
      "@type": "Person",
      "@id": `${BRAND.siteUrl}/#founder`,
      name: BRAND.advisorName,
      jobTitle: BRAND.advisorTitle,
      image: toAbsoluteUrl("/images/advisor-neelima-portrait.jpg"),
    },
    identifier: {
      "@type": "PropertyValue",
      name: "Karnataka Agent RERA Registration",
      value: BRAND.agentRera,
    },
  };
}

export function buildWebSiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${BRAND.siteUrl}/#website`,
    name: BRAND.name,
    alternateName: "Moksha Realty Bengaluru",
    url: BRAND.siteUrl,
    publisher: { "@id": `${BRAND.siteUrl}/#organization` },
    inLanguage: "en-IN",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${BRAND.siteUrl}/projects?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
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
      item: toAbsoluteUrl(item.url),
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

export function buildItemListJsonLd(
  name: string,
  items: { name: string; url: string; image?: string }[]
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      url: toAbsoluteUrl(item.url),
      ...(item.image ? { image: toAbsoluteUrl(item.image) } : {}),
    })),
  };
}

export interface ProjectJsonLdInput {
  title: string;
  slug: string;
  description: string;
  address: string;
  latitude: number;
  longitude: number;
  category: string;
  status: string;
  priceMinLakhs: number | null;
  priceMaxLakhs: number | null;
  areaMinSqft: number | null;
  areaMaxSqft: number | null;
  reraNumber: string | null;
  reraStatus: string;
  builder: { name: string; slug: string };
  city: { name: string; state: string };
  locality: { name: string };
}

export function buildProjectJsonLd(
  project: ProjectJsonLdInput,
  images: string[],
  amenities: string[]
) {
  const url = `${BRAND.siteUrl}/projects/${project.slug}`;
  const lowPriceInr = project.priceMinLakhs ? Math.round(project.priceMinLakhs * 100000) : undefined;
  const highPriceInr = project.priceMaxLakhs ? Math.round(project.priceMaxLakhs * 100000) : undefined;
  const residenceType =
    project.category === "VILLA" || project.category === "INDEPENDENT_HOUSE"
      ? "SingleFamilyResidence"
      : project.category === "APARTMENT"
        ? "ApartmentComplex"
        : "Residence";

  return {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: project.title,
    description: project.description,
    url,
    image: images.map((img) => toAbsoluteUrl(img)),
    ...(lowPriceInr
      ? {
          offers: {
            "@type": highPriceInr && highPriceInr > lowPriceInr ? "AggregateOffer" : "Offer",
            priceCurrency: "INR",
            ...(highPriceInr && highPriceInr > lowPriceInr
              ? { lowPrice: lowPriceInr, highPrice: highPriceInr }
              : { price: lowPriceInr }),
            availability:
              project.status === "PRE_LAUNCH"
                ? "https://schema.org/PreOrder"
                : "https://schema.org/InStock",
            url,
            seller: { "@id": `${BRAND.siteUrl}/#organization` },
          },
        }
      : {}),
    about: {
      "@type": residenceType,
      name: project.title,
      url,
      image: images.map((img) => toAbsoluteUrl(img)),
      address: {
        "@type": "PostalAddress",
        streetAddress: project.address,
        addressLocality: project.locality.name,
        addressRegion: project.city.state,
        addressCountry: "IN",
      },
      geo: {
        "@type": "GeoCoordinates",
        latitude: project.latitude,
        longitude: project.longitude,
      },
      ...(project.areaMaxSqft || project.areaMinSqft
        ? {
            floorSize: {
              "@type": "QuantitativeValue",
              ...(project.areaMinSqft ? { minValue: project.areaMinSqft } : {}),
              ...(project.areaMaxSqft ? { maxValue: project.areaMaxSqft } : {}),
              unitCode: "FTK",
            },
          }
        : {}),
      ...(amenities.length > 0
        ? {
            amenityFeature: amenities.slice(0, 12).map((amenity) => ({
              "@type": "LocationFeatureSpecification",
              name: amenity,
              value: true,
            })),
          }
        : {}),
      ...(project.reraNumber
        ? {
            identifier: {
              "@type": "PropertyValue",
              name: "Karnataka Project RERA",
              value: project.reraNumber,
            },
          }
        : {}),
      developer: {
        "@type": "Organization",
        name: project.builder.name,
        url: `${BRAND.siteUrl}/builders/${project.builder.slug}`,
      },
    },
  };
}

export function buildServiceJsonLd(service: {
  slug: string;
  title: string;
  summary: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.title,
    description: service.summary,
    url: `${BRAND.siteUrl}/services/${service.slug}`,
    serviceType: service.title,
    provider: { "@id": `${BRAND.siteUrl}/#organization` },
    areaServed: {
      "@type": "City",
      name: "Bengaluru",
    },
  };
}
