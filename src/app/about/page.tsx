import React from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ShieldCheck, Phone, Mail, MessageCircle, CheckCircle2 } from "lucide-react";
import { BRAND, buildWhatsAppUrl } from "@/lib/constants";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  toAbsoluteUrl,
} from "@/lib/seo";
import { EnquiryForm } from "@/components/EnquiryForm";

export const metadata: Metadata = buildPageMetadata({
  title: "About Neelima Gupta & Moksha Realty Bengaluru",
  description:
    "Meet Neelima Gupta, Principal Realtor at Moksha Realty (formerly NG Realty), offering Karnataka RERA-transparent real estate advisory across Bengaluru.",
  path: "/about",
  image: "/images/advisor-neelima-portrait.jpg",
  imageAlt: "Neelima Gupta — Principal Realtor, Moksha Realty Bengaluru",
});

export default function AboutPage() {
  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "Home", url: "/" },
    { name: "About", url: "/about" },
  ]);

  const personLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${BRAND.siteUrl}/#founder`,
    name: BRAND.advisorName,
    jobTitle: BRAND.advisorTitle,
    description:
      "Principal Realtor & Founder of Moksha Realty (formerly NG Realty) providing RERA-transparent luxury real estate advisory in Bengaluru.",
    image: toAbsoluteUrl("/images/advisor-neelima-portrait.jpg"),
    telephone: BRAND.phoneDisplay,
    email: BRAND.email,
    worksFor: { "@id": `${BRAND.siteUrl}/#organization` },
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([breadcrumbLd, personLd]) }}
      />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-5 relative h-[440px] rounded-3xl overflow-hidden border border-[#C8A46B]/40 bg-[#121216]">
          <Image
            src="/images/advisor-neelima-portrait.jpg"
            alt="Neelima Gupta — Principal Realtor, Moksha Realty"
            fill
            className="object-cover object-top"
          />
        </div>

        <div className="lg:col-span-7 space-y-5">
          <p className="text-xs uppercase tracking-[0.22em] text-[#8A6D3B] font-semibold">
            Advisory Ethos
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#141418]">
            Personal Guidance Over Portal Noise
          </h1>
          <p className="text-sm sm:text-base text-[#3A3732] leading-relaxed">
            Founded by <strong>{BRAND.advisorName}</strong> ({BRAND.name}, transitioning from {BRAND.previousName}), our practice was created to solve a simple problem homebuyers and NRIs face in Bengaluru: too many inflated claims, unverified pre-launch rumours, and zero accountability after booking.
          </p>
          <p className="text-sm sm:text-base text-[#3A3732] leading-relaxed">
            Moksha Realty combines the structured discovery of modern property platforms with calm, one-on-one advisory—covering residential sales, pre-launch due diligence, home loans, and turnkey interior execution.
          </p>

          <div className="bg-[#F3EFE8] border border-[#E6DFD3] rounded-2xl p-5 space-y-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-[#141418]">
              <ShieldCheck className="w-4 h-4 text-[#8A6D3B]" />
              Registered Real Estate Agent Credentials
            </div>
            <p className="font-mono text-[#141418]">Agent RERA: {BRAND.agentRera}</p>
            <p className="text-[#5D5850]">
              Office: {BRAND.address}
            </p>
            <div className="flex flex-wrap gap-4 pt-1 text-[#141418] font-medium">
              <a href={BRAND.phoneHref} className="inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#C8A46B]" /> {BRAND.phoneDisplay}
              </a>
              <a href={`mailto:${BRAND.email}`} className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#C8A46B]" /> {BRAND.email}
              </a>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href={buildWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#121216] text-[#FAF8F5] text-xs font-semibold"
            >
              <MessageCircle className="w-4 h-4 text-[#C8A46B]" />
              Connect on WhatsApp
            </a>
            <Link
              href="/projects"
              className="px-5 py-3 rounded-full border border-[#E6DFD3] bg-white text-xs font-semibold"
            >
              Explore Curated Projects
            </Link>
          </div>
        </div>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            title: "Discover With Clarity",
            desc: "Explore vetted upcoming, pre-launch, under-construction, and ready projects across Bengaluru.",
          },
          {
            title: "Decide With Data",
            desc: "Compare up to 3 projects side-by-side, inspect floor plans, check RERA status, and estimate EMIs effortlessly.",
          },
          {
            title: "Connect Directly",
            desc: "Direct access to Neelima Gupta for private site tours, home loans, legal review, and interior styling.",
          },
        ].map((item) => (
          <div key={item.title} className="bg-white border border-[#E6DFD3] rounded-2xl p-6 space-y-2">
            <CheckCircle2 className="w-6 h-6 text-[#C8A46B]" />
            <h2 className="font-display text-2xl font-semibold text-[#141418]">{item.title}</h2>
            <p className="text-sm text-[#5D5850]">{item.desc}</p>
          </div>
        ))}
      </section>

      <EnquiryForm source="ABOUT_PAGE" sourcePage="/about" />
    </div>
  );
}
