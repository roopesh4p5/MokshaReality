import React from "react";
import type { Metadata } from "next";
import { CityLandingView } from "@/components/CityLandingView";
import { prisma } from "@/lib/prisma";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const city = await prisma.city.findUnique({ where: { slug: "bangalore" } });
  return buildPageMetadata({
    title:
      city?.seoTitle ||
      "Luxury Apartments, Villas & Upcoming Projects in Bengaluru",
    description:
      city?.seoDescription ||
      "Explore RERA-verified luxury projects across Whitefield, Sarjapur Road, Hebbal, Devanahalli, and Kanakapura Road in Bengaluru.",
    path: "/bangalore",
    image: city?.heroImage || "/images/hero-luxury-residence.jpg",
    imageAlt: "Bengaluru Luxury Real Estate — Moksha Realty",
  });
}

export default async function BangalorePage() {
  return <CityLandingView citySlug="bangalore" />;
}
