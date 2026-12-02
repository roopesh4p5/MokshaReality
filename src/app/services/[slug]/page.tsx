import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Info, MessageCircle } from "lucide-react";
import { SERVICES_DATA, BRAND, buildWhatsAppUrl } from "@/lib/constants";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildServiceJsonLd,
} from "@/lib/seo";
import { EmiCalculator } from "@/components/EmiCalculator";
import { EnquiryForm } from "@/components/EnquiryForm";

export async function generateStaticParams() {
  return SERVICES_DATA.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = SERVICES_DATA.find((s) => s.slug === slug);
  if (!service) return { title: "Service Not Found" };
  return buildPageMetadata({
    title: `${service.title} | ${BRAND.name}`,
    description: service.summary,
    path: `/services/${service.slug}`,
    imageAlt: `${service.title} — ${BRAND.name} Bengaluru`,
  });
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = SERVICES_DATA.find((s) => s.slug === slug);
  if (!service) notFound();

  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "Home", url: "/" },
    { name: "Services", url: "/services" },
    { name: service.shortTitle, url: `/services/${service.slug}` },
  ]);
  const serviceLd = buildServiceJsonLd(service);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([breadcrumbLd, serviceLd]) }}
      />
      <nav aria-label="Breadcrumb" className="text-xs text-[#6E685F] flex gap-1.5">
        <Link href="/" className="hover:text-[#141418]">Home</Link>
        <span>/</span>
        <Link href="/services" className="hover:text-[#141418]">Services</Link>
        <span>/</span>
        <span className="text-[#141418] font-medium">{service.shortTitle}</span>
      </nav>

      <div className="bg-[#121216] text-white rounded-3xl p-7 sm:p-12 space-y-5 border border-[#C8A46B]/30">
        <p className="text-xs uppercase tracking-[0.22em] text-[#C8A46B] font-semibold">
          Moksha Advisory Desk
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold">
          {service.title}
        </h1>
        <p className="text-sm sm:text-base text-[#D7D1C7] max-w-3xl leading-relaxed">
          {service.summary}
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <a
            href="#service-enquiry"
            className="px-5 py-2.5 rounded-full bg-[#C8A46B] text-[#121216] text-xs font-semibold"
          >
            Request Consultation
          </a>
          <a
            href={buildWhatsAppUrl(
              `Hello Neelima, I would like assistance regarding ${service.title} through Moksha Realty.`
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-800 text-white text-xs font-semibold"
          >
            <MessageCircle className="w-4 h-4" />
            WhatsApp Advisory Desk
          </a>
        </div>
      </div>

      {/* Highlights */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {service.highlights.map((item) => (
          <div
            key={item}
            className="bg-white border border-[#E6DFD3] rounded-2xl p-5 flex items-start gap-3"
          >
            <CheckCircle2 className="w-5 h-5 text-[#C8A46B] shrink-0 mt-0.5" />
            <p className="text-sm text-[#1A1A1F] font-medium">{item}</p>
          </div>
        ))}
      </section>

      {service.showEmiCalculator && <EmiCalculator />}

      {/* Clear Scope Disclaimer */}
      <div className="flex items-start gap-3 bg-[#F3EFE8] border border-[#E6DFD3] rounded-2xl p-5 text-xs text-[#4A453E]">
        <Info className="w-4 h-4 text-[#8A6D3B] shrink-0 mt-0.5" />
        <p>
          <strong>Service Scope &amp; Disclaimer:</strong> {service.disclaimer}
        </p>
      </div>

      <div id="service-enquiry">
        <EnquiryForm
          title={`Enquire About ${service.shortTitle}`}
          subtitle="Share your requirements below and Neelima's specialist desk will reach out with clear next steps."
          source={`SERVICE_${service.slug.toUpperCase().replace(/-/g, "_")}`}
          sourcePage={`/services/${service.slug}`}
        />
      </div>
    </div>
  );
}
