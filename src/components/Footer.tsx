import React from "react";
import Link from "next/link";
import { Phone, Mail, MapPin, ShieldCheck, MessageCircle } from "lucide-react";
import { MokshaLogo } from "./MokshaLogo";
import { BRAND, buildWhatsAppUrl, SERVICES_DATA } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="bg-[#121216] text-[#D7D1C7] border-t border-[#C8A46B]/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Brand & Advisor */}
        <div className="space-y-4">
          <MokshaLogo variant="light" />
          <p className="text-sm text-[#B7B0A4] leading-relaxed">
            {BRAND.tagline} Bengaluru&apos;s advisor-led luxury real estate discovery platform curated by{" "}
            <strong className="text-[#FAF8F5] font-medium">{BRAND.advisorName}</strong>.
          </p>
          <div className="space-y-2 text-xs text-[#CFC9BE]">
            <a href={BRAND.phoneHref} className="flex items-center gap-2 hover:text-[#C8A46B]">
              <Phone className="w-3.5 h-3.5 text-[#C8A46B]" />
              {BRAND.phoneDisplay}
            </a>
            <a href={`mailto:${BRAND.email}`} className="flex items-center gap-2 hover:text-[#C8A46B]">
              <Mail className="w-3.5 h-3.5 text-[#C8A46B]" />
              {BRAND.email}
            </a>
            <p className="flex items-start gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#C8A46B] shrink-0 mt-0.5" />
              <span>{BRAND.address}</span>
            </p>
          </div>
          <a
            href={buildWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#C8A46B] text-[#121216] text-xs font-semibold hover:bg-[#D6B57D] transition"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            Chat with Neelima on WhatsApp
          </a>
        </div>

        {/* Bengaluru Discovery & Top Micro-Markets (Internal SEO Links) */}
        <div>
          <h3 className="font-display text-lg text-[#FAF8F5] tracking-wide mb-4">
            Bengaluru Property Search
          </h3>
          <ul className="space-y-2 text-sm text-[#B7B0A4]">
            <li>
              <Link href="/upcoming-projects" className="hover:text-[#C8A46B]">
                Upcoming &amp; Pre-Launch in Bangalore
              </Link>
            </li>
            <li>
              <Link href="/projects" className="hover:text-[#C8A46B]">
                All Bengaluru Curated Projects
              </Link>
            </li>
            <li>
              <Link href="/bangalore/whitefield" className="hover:text-[#C8A46B]">
                Flats in Whitefield, Bengaluru
              </Link>
            </li>
            <li>
              <Link href="/bangalore/sarjapur-road" className="hover:text-[#C8A46B]">
                Apartments on Sarjapur Road
              </Link>
            </li>
            <li>
              <Link href="/bangalore/hebbal" className="hover:text-[#C8A46B]">
                Luxury Homes in Hebbal
              </Link>
            </li>
            <li>
              <Link href="/bangalore/devanahalli" className="hover:text-[#C8A46B]">
                Villas in Devanahalli
              </Link>
            </li>
            <li>
              <Link href="/bangalore/kanakapura-road" className="hover:text-[#C8A46B]">
                Plots on Kanakapura Road
              </Link>
            </li>
            <li>
              <Link href="/properties" className="hover:text-[#C8A46B]">
                Resale, Rentals &amp; Commercial
              </Link>
            </li>
          </ul>
        </div>

        {/* Services & Insights */}
        <div>
          <h3 className="font-display text-lg text-[#FAF8F5] tracking-wide mb-4">
            Advisory Services
          </h3>
          <ul className="space-y-2 text-sm text-[#B7B0A4]">
            {SERVICES_DATA.map((service) => (
              <li key={service.slug}>
                <Link href={`/services/${service.slug}`} className="hover:text-[#C8A46B]">
                  {service.shortTitle}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/post-property" className="hover:text-[#C8A46B]">
                Post Property in Bangalore
              </Link>
            </li>
            <li>
              <Link href="/blog" className="hover:text-[#C8A46B]">
                Bangalore Buying &amp; RERA Guides
              </Link>
            </li>
          </ul>
        </div>

        {/* Compliance & RERA */}
        <div className="space-y-4">
          <h3 className="font-display text-lg text-[#FAF8F5] tracking-wide">
            Karnataka RERA Notice
          </h3>
          <div className="p-4 rounded-xl bg-[#1C1C22] border border-[#2C2C35] space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#E7CFA4]">
              <ShieldCheck className="w-4 h-4 text-[#C8A46B]" />
              Agent RERA Registration
            </div>
            <p className="text-xs font-mono text-[#FAF8F5] break-all">{BRAND.agentRera}</p>
            <p className="text-[11px] text-[#9E978B] leading-relaxed">
              This registration identifies Neelima Gupta / {BRAND.name} as an authorized Karnataka real estate agent. Individual Bengaluru projects carry separate Project RERA registrations displayed on their verified detail pages.
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-xs text-[#9E978B]">
            <Link href="/privacy-policy" className="hover:text-[#C8A46B]">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-[#C8A46B]">
              Terms &amp; Disclaimers
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-[#24242C] py-5 px-4 text-center text-xs text-[#8C867B]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>
            © {new Date().getFullYear()} {BRAND.name}. All rights reserved. Prices marked indicative are subject to developer confirmation.
          </p>
          <p>
            Crafted for Bengaluru homebuyers, investors, and NRIs.
          </p>
        </div>
      </div>
    </footer>
  );
}
