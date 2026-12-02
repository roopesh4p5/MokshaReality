import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Bengaluru Micro-Markets & Locations Directory",
  description:
    "Browse 11 high-growth residential and commercial corridors across Bengaluru (Whitefield, Sarjapur Road, Hebbal, Devanahalli, Kanakapura Road, Electronic City, Yelahanka, Hennur, Thanisandra, Bannerghatta Road, Varthur) with price benchmarks.",
  path: "/locations",
  imageAlt: "Bengaluru Real Estate Micro-Markets & Locations — Moksha Realty",
});

export default async function LocationsDirectoryPage() {
  const cities = await prisma.city.findMany({
    where: { isActive: true },
    include: {
      localities: {
        include: { _count: { select: { projects: true } } },
        orderBy: [{ isFeatured: "desc" }, { displayOrder: "asc" }],
      },
    },
    orderBy: { displayOrder: "asc" },
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.22em] text-[#8A6D3B] font-semibold">
          Corridor Intelligence
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#141418]">
          Bengaluru Property Corridors &amp; Locations
        </h1>
        <p className="text-sm text-[#5D5850] max-w-2xl">
          Select a city or micro-market to view price-per-sq.ft benchmarks, metro &amp; IT park access, schools, hospitals, and verified listings.
        </p>
      </div>

      {cities.map((city) => (
        <section key={city.id} className="space-y-5">
          <div className="flex items-end justify-between border-b border-[#E6DFD3] pb-3">
            <div>
              <h2 className="font-display text-3xl font-semibold text-[#141418]">
                {city.name}
              </h2>
              <p className="text-xs text-[#6E685F]">{city.state}</p>
            </div>
            <Link
              href={`/${city.slug}`}
              className="text-xs font-semibold text-[#8A6D3B] hover:underline"
            >
              Open {city.name} Hub →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {city.localities.map((loc) => (
              <Link
                key={loc.id}
                href={`/${city.slug}/${loc.slug}`}
                className="luxury-card rounded-2xl p-5 flex flex-col justify-between gap-3 group"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-xl font-semibold text-[#141418] group-hover:text-[#9D7A42] flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#C8A46B]" />
                      {loc.name}
                    </h3>
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#FAF8F5] border border-[#E6DFD3]">
                      {loc._count.projects} Projects
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#8A6D3B] mt-1">
                    {loc.avgPricePerSqft}
                  </p>
                  <p className="text-xs text-[#5D5850] mt-2 line-clamp-2">{loc.overview}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#141418]">
                  View Micro-Market <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
