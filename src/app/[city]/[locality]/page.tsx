import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Train, Building2, GraduationCap, HeartPulse, TrendingUp } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { BRAND, safeJsonParse } from "@/lib/constants";
import {
  buildBreadcrumbJsonLd,
  buildItemListJsonLd,
  buildPageMetadata,
} from "@/lib/seo";
import { ProjectCard } from "@/components/ProjectCard";
import { EnquiryForm } from "@/components/EnquiryForm";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string; locality: string }>;
}): Promise<Metadata> {
  const { city: citySlug, locality: localitySlug } = await params;
  const locality = await prisma.locality.findUnique({
    where: { slug: localitySlug },
    include: { city: true },
  });

  if (!locality || locality.city.slug !== citySlug) {
    return { title: "Location Not Found" };
  }

  const title =
    locality.seoTitle ||
    `Flats, Villas & Upcoming Projects in ${locality.name}, ${locality.city.name}`;
  const description =
    locality.seoDescription ||
    `Explore ${locality.name}, ${locality.city.name} real estate: avg price ${locality.avgPricePerSqft}, metro & IT park connectivity, and RERA-checked projects.`;

  return buildPageMetadata({
    title,
    description,
    path: `/${citySlug}/${localitySlug}`,
    image: locality.image,
    imageAlt: `${locality.name}, ${locality.city.name} Real Estate Guide | ${BRAND.name}`,
    keywords: [
      `flats in ${locality.name}`,
      `properties in ${locality.name} ${locality.city.name}`,
      `upcoming projects in ${locality.name}`,
      `${locality.name} property price per sqft`,
    ],
  });
}

export default async function LocalityDetailPage({
  params,
}: {
  params: Promise<{ city: string; locality: string }>;
}) {
  const { city: citySlug, locality: localitySlug } = await params;

  const locality = await prisma.locality.findUnique({
    where: { slug: localitySlug },
    include: {
      city: true,
      projects: {
        where: { publishStatus: "PUBLISHED" },
        include: {
          builder: { select: { name: true, slug: true } },
          city: { select: { name: true, slug: true } },
          locality: { select: { name: true, slug: true } },
        },
        orderBy: [{ isFeatured: "desc" }, { homepageOrder: "asc" }],
      },
    },
  });

  if (!locality || locality.city.slug !== citySlug) {
    notFound();
  }

  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "Home", url: "/" },
    { name: locality.city.name, url: `/${locality.city.slug}` },
    { name: locality.name, url: `/${locality.city.slug}/${locality.slug}` },
  ]);

  const placeLd = {
    "@context": "https://schema.org",
    "@type": "Place",
    name: `${locality.name}, ${locality.city.name}`,
    description: locality.overview,
    url: `${BRAND.siteUrl}/${locality.city.slug}/${locality.slug}`,
    image: `${BRAND.siteUrl}${locality.image}`,
    containedInPlace: {
      "@type": "City",
      name: locality.city.name,
    },
  };

  const listLd = buildItemListJsonLd(
    `Properties & Projects in ${locality.name}, ${locality.city.name}`,
    locality.projects.map((p) => ({
      name: p.title,
      url: `/projects/${p.slug}`,
      image: safeJsonParse<string[]>(p.images, [locality.image])[0],
    }))
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([breadcrumbLd, placeLd, listLd]),
        }}
      />

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#6E685F] flex gap-1.5">
        <Link href="/" className="hover:text-[#141418]">Home</Link>
        <span>/</span>
        <Link href={`/${locality.city.slug}`} className="hover:text-[#141418]">
          {locality.city.name}
        </Link>
        <span>/</span>
        <span className="text-[#141418] font-medium">{locality.name}</span>
      </nav>

      {/* Locality Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-[#121216] text-white rounded-3xl overflow-hidden border border-[#C8A46B]/30">
        <div className="lg:col-span-7 p-7 sm:p-10 space-y-4">
          <p className="text-xs uppercase tracking-[0.22em] text-[#C8A46B] font-semibold">
            {locality.city.name} Micro-Market Dossier
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold">
            Properties in {locality.name}
          </h1>
          <p className="text-sm sm:text-base text-[#D7D1C7] leading-relaxed">
            {locality.overview}
          </p>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1C1C22] border border-[#2E2E38] text-xs">
            <TrendingUp className="w-4 h-4 text-[#C8A46B]" />
            <span>
              Indicative Benchmark: <strong className="text-[#E7CFA4]">{locality.avgPricePerSqft}</strong>
            </span>
          </div>
          <p className="text-xs text-[#B7B0A4]">{locality.appreciationNote}</p>
        </div>

        <div className="lg:col-span-5 relative h-64 lg:h-full min-h-[280px]">
          <Image
            src={locality.image}
            alt={`${locality.name}, ${locality.city.name}`}
            fill
            className="object-cover"
          />
        </div>
      </div>

      {/* Infrastructure & Useful Nearby Places */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: Train, label: "Metro & Transit", value: locality.metroConnectivity },
          { icon: Building2, label: "Major IT & Business Hubs", value: locality.itParksNearby },
          { icon: GraduationCap, label: "Leading Schools", value: locality.schoolsNearby },
          { icon: HeartPulse, label: "Hospitals & Healthcare", value: locality.hospitalsNearby },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="bg-white border border-[#E6DFD3] rounded-2xl p-5 space-y-2"
            >
              <Icon className="w-5 h-5 text-[#C8A46B]" />
              <h2 className="text-xs uppercase tracking-wider font-semibold text-[#8A6D3B]">
                {item.label}
              </h2>
              <p className="text-xs sm:text-sm text-[#2A292E] leading-relaxed">{item.value}</p>
            </div>
          );
        })}
      </section>

      {/* Projects in Locality */}
      <section className="space-y-6">
        <div className="flex items-end justify-between">
          <h2 className="font-display text-3xl font-semibold text-[#141418]">
            Curated Projects in {locality.name}
          </h2>
          <Link
            href={`/projects?city=${locality.city.slug}&locality=${locality.slug}`}
            className="text-xs font-semibold text-[#8A6D3B] hover:underline"
          >
            Filter in Search →
          </Link>
        </div>

        {locality.projects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {locality.projects.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        ) : (
          <div className="bg-white border border-[#E6DFD3] rounded-2xl p-8 text-center space-y-2">
            <p className="font-display text-2xl font-semibold text-[#141418]">
              Private &amp; Upcoming Mandates Available in {locality.name}
            </p>
            <p className="text-sm text-[#5D5850]">
              Contact Neelima Gupta for off-market, resale, and upcoming developer inventory in {locality.name}.
            </p>
          </div>
        )}
      </section>

      <EnquiryForm
        defaultCity={locality.city.name}
        defaultLocality={locality.name}
        source="LOCALITY_PAGE"
        sourcePage={`/${locality.city.slug}/${locality.slug}`}
        title={`Explore ${locality.name} With Neelima Gupta`}
      />
    </div>
  );
}
