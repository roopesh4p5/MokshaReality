import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { MapPin, Maximize2, MessageCircle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { CATEGORY_LABELS, buildWhatsAppUrl, safeJsonParse } from "@/lib/constants";
import { buildPageMetadata } from "@/lib/seo";
import { EnquiryForm } from "@/components/EnquiryForm";
import { ProjectImagePlaceholder } from "@/components/ProjectImagePlaceholder";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Resale Homes, Rentals & Commercial Leases in Bengaluru",
  description:
    "Explore verified resale apartments, independent villas, executive rentals, and Grade-A office leases across Whitefield, Sarjapur, Hebbal, and Kanakapura Road, Bengaluru.",
  path: "/properties",
  image: "/images/interior-luxury-living.jpg",
  imageAlt: "Verified Resale, Rental & Commercial Properties in Bengaluru",
});

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const transaction = sp.transaction || "";
  const city = sp.city || "";
  const propertyType = sp.category || sp.type || "";
  const furnishing = sp.furnishing || "";

  const where: Record<string, unknown> = { publishStatus: "PUBLISHED" };
  if (transaction) where.transactionType = transaction;
  if (city) where.city = { slug: city };
  if (propertyType) where.propertyType = propertyType;
  if (furnishing) where.furnishing = furnishing;

  const properties = await prisma.property.findMany({
    where,
    include: {
      city: { select: { name: true, slug: true } },
      locality: { select: { name: true, slug: true } },
    },
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.22em] text-[#8A6D3B] font-semibold">
            Verified Inventory
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#141418]">
            Resale, Rentals &amp; Commercial Leasing
          </h1>
          <p className="text-sm text-[#5D5850] max-w-2xl">
            Owner-verified ready residences and Grade-A commercial spaces across Bengaluru.
          </p>
        </div>
        <Link
          href="/post-property"
          className="px-5 py-2.5 rounded-full bg-[#121216] text-[#E7CFA4] text-xs font-semibold shrink-0 hover:bg-[#26262E]"
        >
          + Post Your Property Free
        </Link>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { label: "All Listings", href: "/properties", active: !transaction && !city },
          { label: "Buy / Resale", href: "/properties?transaction=BUY", active: transaction === "BUY" },
          { label: "Rent Residential", href: "/properties?transaction=RENT", active: transaction === "RENT" },
          { label: "Commercial Lease", href: "/properties?transaction=LEASE", active: transaction === "LEASE" },
        ].map((pill) => (
          <Link
            key={pill.label}
            href={pill.href}
            className={`px-4 py-2 rounded-full text-xs font-semibold border transition ${
              pill.active
                ? "bg-[#121216] text-[#FAF8F5] border-[#121216]"
                : "bg-white text-[#4A453E] border-[#E6DFD3] hover:border-[#C8A46B]"
            }`}
          >
            {pill.label}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {properties.map((prop) => {
          const images = safeJsonParse<string[]>(prop.images, []);
          return (
            <article
              key={prop.id}
              className="luxury-card rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="relative h-52 bg-[#1C1C22]">
                  {images[0] ? (
                    <Image
                      src={images[0]}
                      alt={prop.title}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <ProjectImagePlaceholder title={prop.title} />
                  )}
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#121216]/85 text-[#E7CFA4]">
                    {prop.transactionType} · {CATEGORY_LABELS[prop.propertyType] || prop.propertyType}
                  </span>
                  <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent px-4 py-3">
                    <p className="text-white font-semibold text-lg">{prop.priceDisplay}</p>
                  </div>
                </div>

                <div className="p-5 space-y-2.5">
                  <h2 className="font-display text-xl font-semibold text-[#141418]">
                    {prop.title}
                  </h2>
                  <p className="flex items-center gap-1.5 text-xs text-[#5D5850]">
                    <MapPin className="w-3.5 h-3.5 text-[#C8A46B]" />
                    {prop.locality.name}, {prop.city.name}
                  </p>
                  <p className="text-xs text-[#5D5850] line-clamp-2">{prop.description}</p>
                  <div className="flex flex-wrap gap-3 pt-2 text-xs text-[#3A3732] border-t border-[#F0EAE0]">
                    <span className="inline-flex items-center gap-1">
                      <Maximize2 className="w-3.5 h-3.5 text-[#C8A46B]" />
                      {prop.areaSqft} sq.ft
                    </span>
                    {prop.bhk && <span>{prop.bhk} BHK</span>}
                    <span>{prop.furnishing.replace("_", " ")}</span>
                  </div>
                </div>
              </div>

              <div className="px-5 pb-5 flex gap-2">
                <a
                  href={buildWhatsAppUrl(
                    `Hello Neelima, I am interested in the ${prop.transactionType} listing "${prop.title}" in ${prop.locality.name} (${prop.priceDisplay}).`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Enquiry
                </a>
                <a
                  href="#property-enquiry"
                  className="px-4 py-2.5 rounded-full border border-[#E6DFD3] text-xs font-semibold hover:border-[#C8A46B]"
                >
                  Schedule Tour
                </a>
              </div>
            </article>
          );
        })}
      </div>

      <div id="property-enquiry" className="pt-4">
        <EnquiryForm
          title="Looking for Specific Resale, Rental, or Commercial Space?"
          subtitle="Tell us your exact floor area, furnishing, or lease budget—our advisory desk matches verified off-market options too."
          source="PROPERTIES_PAGE"
          sourcePage="/properties"
        />
      </div>
    </div>
  );
}
