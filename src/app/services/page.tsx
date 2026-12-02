import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { SERVICES_DATA } from "@/lib/constants";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { EmiCalculator } from "@/components/EmiCalculator";
import { EnquiryForm } from "@/components/EnquiryForm";

export const metadata: Metadata = buildPageMetadata({
  title: "Real Estate Advisory, Home Loans, Interiors & Legal Services",
  description:
    "Explore Moksha Realty's integrated advisory services: Home loans & EMI planning, bespoke interior design, RERA legal due diligence, NRI property management, and investment advisory.",
  path: "/services",
  image: "/images/interior-luxury-living.jpg",
  imageAlt: "Moksha Realty Advisory, Home Loans & Interior Design Services",
});

export default function ServicesOverviewPage() {
  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "Home", url: "/" },
    { name: "Services", url: "/services" },
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <div className="space-y-3 max-w-3xl">
        <p className="text-xs uppercase tracking-[0.22em] text-[#8A6D3B] font-semibold">
          Beyond Transactions
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#141418]">
          End-to-End Real Estate Advisory Services
        </h1>
        <p className="text-sm sm:text-base text-[#5D5850] leading-relaxed">
          From evaluating RERA titles and structuring home loans to executing turnkey luxury interiors and managing NRI assets, Neelima Gupta coordinates every milestone under one trusted roof.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {SERVICES_DATA.map((service) => (
          <Link
            key={service.slug}
            href={`/services/${service.slug}`}
            className="luxury-card rounded-2xl p-6 flex flex-col justify-between gap-4 group"
          >
            <div className="space-y-3">
              <h2 className="font-display text-2xl font-semibold text-[#141418] group-hover:text-[#9D7A42]">
                {service.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#5D5850] leading-relaxed">
                {service.summary}
              </p>
              <ul className="space-y-1.5 pt-2">
                {service.highlights.slice(0, 3).map((h) => (
                  <li key={h} className="flex items-start gap-2 text-xs text-[#3A3732]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#C8A46B] shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141418]">
              Explore Service <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>
        ))}
      </div>

      <EmiCalculator />

      <EnquiryForm
        title="Request a Service Consultation"
        source="SERVICES_OVERVIEW"
        sourcePage="/services"
      />
    </div>
  );
}
