"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Phone,
  MessageCircle,
  Menu,
  X,
  Heart,
  Scale,
  ChevronDown,
  MapPin,
} from "lucide-react";
import { MokshaLogo } from "./MokshaLogo";
import { BRAND, buildWhatsAppUrl } from "@/lib/constants";
import { useUserPreferences } from "./UserPreferencesProvider";

interface NavDropdownItem {
  label: string;
  desc?: string;
  href: string;
  featured?: boolean;
}

interface NavGroup {
  id: string;
  label: string;
  href: string;
  items: NavDropdownItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: "properties",
    label: "Properties",
    href: "/projects",
    items: [
      { label: "All Bengaluru Projects", desc: "Apartments, Villas & Plots", href: "/projects" },
      { label: "Upcoming & Pre-Launch", desc: "Early EOI & indicative access", href: "/upcoming-projects" },
      { label: "New Launches", desc: "Fresh RERA-approved releases", href: "/projects?status=NEW_LAUNCH" },
      { label: "Ready to Move", desc: "OC received residences", href: "/projects?status=READY_TO_MOVE" },
      { label: "Resale, Rentals & Commercial", desc: "Verified owner mandates", href: "/properties" },
      { label: "Compare Projects", desc: "Side-by-side up to 3 projects", href: "/compare" },
    ],
  },
  {
    id: "locations",
    label: "Locations",
    href: "/bangalore",
    items: [
      {
        label: "Interactive Bengaluru Map",
        desc: "Explore live price pins & clusters",
        href: "/projects?view=map",
        featured: true,
      },
      { label: "Bengaluru Overview", desc: "All 11 growth corridors", href: "/bangalore" },
      { label: "Whitefield", desc: "East ITPL & Purple Line Metro", href: "/bangalore/whitefield" },
      { label: "Sarjapur Road", desc: "Townships & school belt", href: "/bangalore/sarjapur-road" },
      { label: "Hebbal", desc: "Lakefront luxury & airport gateway", href: "/bangalore/hebbal" },
      { label: "Devanahalli", desc: "Gated villas & Aerospace corridor", href: "/bangalore/devanahalli" },
      { label: "Kanakapura Road", desc: "Green Line Metro & villa plots", href: "/bangalore/kanakapura-road" },
      { label: "View All 11 Localities →", href: "/locations" },
    ],
  },
  {
    id: "services",
    label: "Services",
    href: "/services",
    items: [
      { label: "Home Loans & EMI Calculator", desc: "Bank tie-ups & EMI planner", href: "/services/home-loans" },
      { label: "Interior Design", desc: "Turnkey luxury home styling", href: "/services/interior-design" },
      { label: "Legal & RERA Verification", desc: "Title, EC & A-Khata checks", href: "/services/legal-assistance" },
      { label: "NRI Property Management", desc: "Remote asset stewardship", href: "/services/property-management" },
      { label: "Investment Advisory", desc: "Growth corridor strategy", href: "/services/investment-advisory" },
      { label: "Post Property Free", desc: "List your Bangalore property", href: "/post-property" },
    ],
  },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>("properties");
  const { savedProjectIds, compareProjectIds } = useUserPreferences();

  if (pathname?.startsWith("/app/admin")) {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#E6DFD3] bg-[#FAF8F5]/95 backdrop-blur-md">
      {/* Main Minimal Nav */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="shrink-0 min-w-0">
          <MokshaLogo variant="dark" />
        </Link>

        {/* Clean 5-Item Desktop Navigation with Sub-Menus */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-7 text-[13px] font-medium text-[#2A292E]"
        >
          {NAV_GROUPS.map((group) => {
            const isOpen = openDropdown === group.id;
            return (
              <div
                key={group.id}
                className="relative"
                onMouseEnter={() => setOpenDropdown(group.id)}
                onMouseLeave={() => setOpenDropdown(null)}
              >
                <Link
                  href={group.href}
                  onClick={() => setOpenDropdown(null)}
                  className="inline-flex items-center gap-1 py-2 hover:text-[#9D7A42] transition whitespace-nowrap"
                >
                  {group.label}
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                </Link>

                {isOpen && (
                  <div className="absolute left-0 top-full pt-1 w-72 z-50">
                    <div className="bg-white border border-[#E6DFD3] rounded-2xl shadow-xl p-2 space-y-0.5">
                      {group.items.map((item) => (
                        <Link
                          key={item.label}
                          href={item.href}
                          onClick={() => setOpenDropdown(null)}
                          className={`block px-3.5 py-2.5 rounded-xl transition group ${
                            item.featured
                              ? "bg-[#121216] text-[#FAF8F5] hover:bg-[#23232B] mb-1"
                              : "hover:bg-[#FAF8F5]"
                          }`}
                        >
                          <span
                            className={`flex items-center gap-1.5 text-xs font-semibold ${
                              item.featured
                                ? "text-[#E7CFA4]"
                                : "text-[#141418] group-hover:text-[#9D7A42]"
                            }`}
                          >
                            {item.featured && <MapPin className="w-3.5 h-3.5 text-[#C8A46B]" />}
                            {item.label}
                          </span>
                          {item.desc && (
                            <span
                              className={`block text-[11px] mt-0.5 ${
                                item.featured ? "text-[#B7B0A4]" : "text-[#6E685F]"
                              }`}
                            >
                              {item.desc}
                            </span>
                          )}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          <Link
            href="/blog"
            className={`hover:text-[#9D7A42] transition whitespace-nowrap ${
              pathname?.startsWith("/blog") ? "text-[#9D7A42] font-semibold" : ""
            }`}
          >
            Guides
          </Link>

          <Link
            href="/about"
            className={`hover:text-[#9D7A42] transition whitespace-nowrap ${
              pathname === "/about" ? "text-[#9D7A42] font-semibold" : ""
            }`}
          >
            About
          </Link>
        </nav>

        {/* Minimal Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {compareProjectIds.length > 0 && (
            <Link
              href={`/compare?ids=${compareProjectIds.join(",")}`}
              title="Compare Selected Projects"
              className="relative inline-flex items-center justify-center w-9 h-9 rounded-full border border-[#E6DFD3] bg-white text-[#1A1A1F] hover:border-[#C8A46B] transition"
            >
              <Scale className="w-4 h-4" />
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#121216] text-[#E7CFA4] text-[10px] font-semibold flex items-center justify-center">
                {compareProjectIds.length}
              </span>
            </Link>
          )}

          <Link
            href="/saved"
            title="Saved Wishlist"
            className="relative inline-flex items-center justify-center w-9 h-9 rounded-full border border-[#E6DFD3] bg-white text-[#1A1A1F] hover:border-[#C8A46B] transition"
          >
            <Heart className="w-4 h-4" />
            {savedProjectIds.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#B78478] text-white text-[10px] font-semibold flex items-center justify-center">
                {savedProjectIds.length}
              </span>
            )}
          </Link>

          <Link
            href="/contact"
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[#121216] text-[#FAF8F5] text-xs font-semibold hover:bg-[#26262E] transition whitespace-nowrap"
          >
            Book Consultation
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle Menu"
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E6DFD3] bg-white text-[#1A1A1F]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Clean Accordion Mobile Menu */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E6DFD3] bg-[#FAF8F5] px-4 py-4 space-y-3 max-h-[80vh] overflow-y-auto">
          {NAV_GROUPS.map((group) => {
            const expanded = mobileExpanded === group.id;
            return (
              <div key={group.id} className="bg-white border border-[#E6DFD3] rounded-2xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setMobileExpanded(expanded ? null : group.id)}
                  className="w-full px-4 py-3 flex items-center justify-between text-sm font-semibold text-[#141418]"
                >
                  <span>{group.label}</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
                </button>
                {expanded && (
                  <div className="px-2 pb-2 space-y-1 border-t border-[#F0EAE0] pt-2">
                    {group.items.map((item) => (
                      <Link
                        key={item.label}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className="block px-3 py-2 rounded-xl text-xs font-medium text-[#2A292E] hover:bg-[#FAF8F5]"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/blog"
              onClick={() => setMobileOpen(false)}
              className="px-4 py-2.5 rounded-xl bg-white border border-[#E6DFD3] text-xs font-semibold text-center"
            >
              Buying Guides
            </Link>
            <Link
              href="/about"
              onClick={() => setMobileOpen(false)}
              className="px-4 py-2.5 rounded-xl bg-white border border-[#E6DFD3] text-xs font-semibold text-center"
            >
              About Neelima
            </Link>
          </div>

          <div className="flex gap-2 pt-1">
            <a
              href={BRAND.phoneHref}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full border border-[#121216] text-xs font-semibold"
            >
              <Phone className="w-3.5 h-3.5" />
              Call
            </a>
            <a
              href={buildWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-emerald-800 text-white text-xs font-semibold"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp
            </a>
            <Link
              href="/contact"
              onClick={() => setMobileOpen(false)}
              className="flex-1 inline-flex items-center justify-center py-2.5 rounded-full bg-[#121216] text-[#FAF8F5] text-xs font-semibold"
            >
              Consult
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
