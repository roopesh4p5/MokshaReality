import React from "react";
import type { Metadata } from "next";
import { CityLandingView } from "@/components/CityLandingView";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const city = await prisma.city.findUnique({ where: { slug: "bangalore" } });
  return {
    title:
      city?.seoTitle ||
      "Luxury Apartments, Villas & Upcoming Projects in Bengaluru",
    description:
      city?.seoDescription ||
      "Explore RERA-verified luxury projects across Whitefield, Sarjapur Road, Hebbal, Devanahalli, and Kanakapura Road in Bengaluru.",
    alternates: { canonical: "/bangalore" },
  };
}

export default async function BangalorePage() {
  return <CityLandingView citySlug="bangalore" />;
}
