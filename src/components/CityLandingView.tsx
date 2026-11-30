import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Train, Building, ArrowRight, MapPin } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ProjectCard } from "./ProjectCard";
import { BengaluruMapLibre } from "./BengaluruMapLibre";
import { EnquiryForm } from "./EnquiryForm";
import { buildBreadcrumbJsonLd } from "@/lib/seo";

export async function CityLandingView({ citySlug }: { citySlug: "bangalore" }) {
  const city = await prisma.city.findUnique({
    where: { slug: citySlug },
    include: {
      localities: {
        include: { _count: { select: { projects: true } } },
        orderBy: [{ isFeatured: "desc" }, { displayOrder: "asc" }],
      },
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

  if (!city) return null;

  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "Home", url: "/" },
    { name: city.name, url: `/${city.slug}` },
  ]);

  return (
    <div className="space-y-14 pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      {/* Hero Banner */}
      <section className="relative bg-[#121216] text-white py-16 sm:py-24 overflow-hidden">
        <div className="absolute inset-0">
          <Image
            src={city.heroImage}
            alt={`${city.name} luxury real estate`}
            fill
            className="object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#121216] via-[#121216]/70 to-transparent" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 space-y-4">
          <p className="text-xs uppercase tracking-[0.24em] text-[#C8A46B] font-semibold">
            {city.state} · Curated Market Hub
          </p>
          <h1 className="font-display text-4xl sm:text-6xl font-semibold">
            Real Estate in {city.name}
          </h1>
          <p className="text-sm sm:text-base text-[#D7D1C7] max-w-3xl leading-relaxed">
            {city.overview}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href={`/projects?city=${city.slug}`}
              className="px-5 py-2.5 rounded-full bg-[#C8A46B] text-[#121216] text-xs font-semibold"
            >
              Filter All {city.name} Projects
            </Link>
            <Link
              href="/upcoming-projects"
              className="px-5 py-2.5 rounded-full border border-white/25 text-xs font-semibold hover:border-[#C8A46B]"
            >
              Explore Pre-Launch in Bengaluru →
            </Link>
          </div>
        </div>
      </section>

      {/* Locality Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[#8A6D3B] font-semibold">
            {city.localities.length} Covered Micro-Markets
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#141418] mt-1">
            Top Localities in {city.name}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {city.localities.map((loc) => (
            <Link
              key={loc.id}
              href={`/${city.slug}/${loc.slug}`}
              className="luxury-card rounded-2xl p-5 space-y-3 group"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#141418] group-hover:text-[#9D7A42]">
                    {loc.name}
                  </h3>
                  <p className="text-xs font-semibold text-[#8A6D3B] mt-0.5">
                    {loc.avgPricePerSqft}
                  </p>
                </div>
                <span className="text-[11px] bg-[#FAF8F5] border border-[#E6DFD3] px-2.5 py-1 rounded-full font-medium">
                  {loc._count.projects} Projects
                </span>
              </div>
              <p className="text-xs text-[#5D5850] leading-relaxed">{loc.overview}</p>
              <div className="pt-2 border-t border-[#F0EAE0] space-y-1 text-[11px] text-[#4A453E]">
                <p className="flex items-center gap-1.5">
                  <Train className="w-3.5 h-3.5 text-[#C8A46B] shrink-0" />
                  <span className="truncate">{loc.metroConnectivity}</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-[#C8A46B] shrink-0" />
                  <span className="truncate">{loc.itParksNearby}</span>
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#141418] pt-1">
                Explore {loc.name} Guide <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Projects in City */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#141418]">
          Featured Projects in {city.name}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {city.projects.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      </section>

      {/* Bengaluru MapLibre Map */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4">
        <h2 className="font-display text-3xl font-semibold text-[#141418] flex items-center gap-2">
          <MapPin className="w-6 h-6 text-[#C8A46B]" />
          {city.name} Interactive Map
        </h2>
        <BengaluruMapLibre projects={city.projects} />
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6">
        <EnquiryForm
          defaultCity={city.name}
          source={`CITY_PAGE_${city.slug.toUpperCase()}`}
          sourcePage={`/${city.slug}`}
          title={`Get Personalized ${city.name} Recommendations`}
        />
      </section>
    </div>
  );
}
