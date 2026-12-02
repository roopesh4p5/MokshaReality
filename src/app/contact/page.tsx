import React from "react";
import type { Metadata } from "next";
import { Phone, Mail, MapPin, MessageCircle, ShieldCheck } from "lucide-react";
import { BRAND, buildWhatsAppUrl } from "@/lib/constants";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { EnquiryForm } from "@/components/EnquiryForm";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact Neelima Gupta | Book a Consultation — Moksha Realty Bengaluru",
  description:
    "Connect with Neelima Gupta at Moksha Realty in Bengaluru for project shortlisting, site visits, home loans, or owner listings.",
  path: "/contact",
  imageAlt: "Book a Private Advisory Consultation with Moksha Realty Bengaluru",
});

export default function ContactPage() {
  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "Home", url: "/" },
    { name: "Contact", url: "/contact" },
  ]);

  const contactLd = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    name: "Book a Private Advisory Consultation — Moksha Realty Bengaluru",
    url: `${BRAND.siteUrl}/contact`,
    mainEntity: { "@id": `${BRAND.siteUrl}/#organization` },
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([breadcrumbLd, contactLd]) }}
      />
      <div className="space-y-2 max-w-2xl">
        <p className="text-xs uppercase tracking-[0.22em] text-[#8A6D3B] font-semibold">
          Direct Concierge
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#141418]">
          Book a Private Advisory Consultation
        </h1>
        <p className="text-sm text-[#5D5850]">
          Reach Neelima Gupta directly by phone, WhatsApp, or consultation request for Bengaluru properties.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-[#121216] text-[#FAF8F5] rounded-3xl p-7 space-y-5 border border-[#C8A46B]/30">
            <div>
              <p className="text-xs uppercase tracking-widest text-[#C8A46B] font-semibold">
                {BRAND.name}
              </p>
              <h2 className="font-display text-3xl font-semibold text-white mt-1">
                {BRAND.advisorName}
              </h2>
              <p className="text-xs text-[#B7B0A4]">{BRAND.advisorTitle}</p>
            </div>

            <div className="space-y-3 text-sm">
              <a href={BRAND.phoneHref} className="flex items-center gap-3 hover:text-[#C8A46B]">
                <Phone className="w-4 h-4 text-[#C8A46B]" />
                <span>{BRAND.phoneDisplay}</span>
              </a>
              <a href={`mailto:${BRAND.email}`} className="flex items-center gap-3 hover:text-[#C8A46B]">
                <Mail className="w-4 h-4 text-[#C8A46B]" />
                <span>{BRAND.email}</span>
              </a>
              <p className="flex items-start gap-3 text-[#D7D1C7]">
                <MapPin className="w-4 h-4 text-[#C8A46B] shrink-0 mt-1" />
                <span>{BRAND.address}</span>
              </p>
            </div>

            <div className="pt-3 border-t border-[#2A2A32] text-xs space-y-1">
              <div className="flex items-center gap-1.5 text-[#E7CFA4] font-semibold">
                <ShieldCheck className="w-4 h-4 text-[#C8A46B]" />
                Agent RERA Registration
              </div>
              <p className="font-mono text-[#CFC9BE] break-all">{BRAND.agentRera}</p>
            </div>

            <a
              href={buildWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-[#C8A46B] text-[#121216] text-xs font-semibold hover:bg-[#D6B57D]"
            >
              <MessageCircle className="w-4 h-4" />
              Start WhatsApp Conversation
            </a>
          </div>
        </div>

        <div className="lg:col-span-7">
          <EnquiryForm source="CONTACT_PAGE" sourcePage="/contact" />
        </div>
      </div>
    </div>
  );
}
