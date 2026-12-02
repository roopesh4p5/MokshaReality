import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Building2, Award, MapPin } from "lucide-react";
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
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const builder = await prisma.builder.findUnique({ where: { slug } });
  if (!builder) return { title: "Developer Not Found" };
  return buildPageMetadata({
    title: builder.seoTitle || `${builder.name} Projects in Bengaluru | ${BRAND.name}`,
    description: builder.seoDescription || builder.description,
    path: `/builders/${builder.slug}`,
    imageAlt: `${builder.name} residential and commercial developments in Bengaluru`,
    keywords: [
      `${builder.name} Bangalore`,
      `${builder.name} upcoming projects`,
      `${builder.name} flats Bengaluru`,
    ],
  });
}

export default async function BuilderDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const builder = await prisma.builder.findUnique({
    where: { slug },
    include: {
      projects: {
        where: { publishStatus: "PUBLISHED" },
        include: {
          builder: { select: { name: true, slug: true } },
          city: { select: { name: true, slug: true } },
          locality: { select: { name: true, slug: true } },
        },
      },
    },
  });

  if (!builder) notFound();

  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "Home", url: "/" },
    { name: "Bengaluru", url: "/bangalore" },
    { name: builder.name, url: `/builders/${builder.slug}` },
  ]);

  const builderLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: builder.name,
    description: builder.description,
    url: `${BRAND.siteUrl}/builders/${builder.slug}`,
    foundingDate: String(builder.establishedYear),
    address: {
      "@type": "PostalAddress",
      addressLocality: builder.headquarters,
      addressCountry: "IN",
    },
  };

  const listLd = buildItemListJsonLd(
    `${builder.name} Curated Projects`,
    builder.projects.map((p) => ({
      name: p.title,
      url: `/projects/${p.slug}`,
      image: safeJsonParse<string[]>(p.images, ["/images/hero-luxury-residence.jpg"])[0],
    }))
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([breadcrumbLd, builderLd, listLd]),
        }}
      />
      <div className="bg-[#121216] text-white rounded-3xl p-7 sm:p-10 space-y-4 border border-[#C8A46B]/30">
        <p className="text-xs uppercase tracking-[0.22em] text-[#C8A46B] font-semibold">
          Developer Profile · {builder.tagline}
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold">{builder.name}</h1>
        <p className="text-sm sm:text-base text-[#D7D1C7] max-w-3xl leading-relaxed">
          {builder.description}
        </p>
        <div className="flex flex-wrap gap-6 pt-2 text-xs text-[#E7CFA4]">
          <span className="inline-flex items-center gap-1.5">
            <Award className="w-4 h-4 text-[#C8A46B]" /> Est. {builder.establishedYear}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-[#C8A46B]" /> {builder.completedProjectsCount}+ Completed Projects
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-[#C8A46B]" /> HQ: {builder.headquarters}
          </span>
        </div>
      </div>

      <section className="space-y-6">
        <h2 className="font-display text-3xl font-semibold text-[#141418]">
          Active &amp; Upcoming {builder.name} Projects
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {builder.projects.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      </section>

      <EnquiryForm
        title={`Request ${builder.name} Availability & Cost Sheets`}
        source="BUILDER_PAGE"
        sourcePage={`/builders/${builder.slug}`}
      />
    </div>
  );
}
