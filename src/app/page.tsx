import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Building2,
  ShieldCheck,
  Sparkles,
  MapPin,
  CheckCircle2,
  Star,
  Phone,
  MessageCircle,
  BookOpen,
  Compass,
  Landmark,
  Paintbrush,
  Scale,
  Globe2,
  HelpCircle,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { BRAND, SERVICES_DATA, buildWhatsAppUrl, safeJsonParse } from "@/lib/constants";
import { buildFaqJsonLd, buildItemListJsonLd, buildPageMetadata } from "@/lib/seo";
import { HeroSearchWidget } from "@/components/HeroSearchWidget";
import { ProjectCard } from "@/components/ProjectCard";
import { BengaluruMapLibre } from "@/components/BengaluruMapLibre";
import { EnquiryForm } from "@/components/EnquiryForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: `${BRAND.name} | Flats, Villas & Upcoming Projects in Bengaluru (Bangalore)`,
    description:
      "Discover RERA-verified apartments, luxury villas, residential plots, and pre-launch projects in Bangalore (Whitefield, Sarjapur Road, Hebbal, Devanahalli, Kanakapura Road) with Principal Realtor Neelima Gupta.",
    path: "/",
    imageAlt: "Moksha Realty Luxury Residences in Bengaluru",
  }),
  title: {
    absolute: `${BRAND.name} | Flats, Villas & Upcoming Projects in Bengaluru (Bangalore)`,
  },
};

const BANGALORE_FAQS = [
  {
    question: "Which areas in Bengaluru offer the best appreciation and livability in 2026–2027?",
    answer:
      "East Bengaluru (Whitefield, Varthur, and Sarjapur Road) leads in IT-corridor demand and Purple Line Metro access, while North Bengaluru (Hebbal, Thanisandra, Yelahanka, and Devanahalli) delivers strong luxury villa and airport-corridor appreciation. South Bengaluru (Kanakapura Road and Bannerghatta Road) remains prized for Green Line Metro access and serene family neighborhoods.",
  },
  {
    question: "How does Moksha Realty verify Karnataka RERA before recommending a Bangalore project?",
    answer:
      "We strictly separate Neelima Gupta's Karnataka Agent RERA registration (PRM/KA/RERA/1251/309/AG/250523/005815) from each development's individual Project RERA ID. Pre-launch projects awaiting Karnataka RERA allotment are explicitly marked 'RERA Pending' with 'Indicative Pricing' so buyers never mistake early EOI briefs for confirmed inventory.",
  },
  {
    question: "Can NRIs buy apartments, villas, or residential plots in Bangalore remotely?",
    answer:
      "Yes. NRIs and OCIs can purchase residential and commercial properties in Bengaluru via inward remittance or NRE/NRO accounts. Moksha Realty coordinates live video walkthroughs, Karnataka RERA & A-Khata legal checks, NRI home loans, Power of Attorney documentation, and post-handover property management.",
  },
  {
    question: "Does Moksha Realty assist with home loans and interiors after buying a property in Bengaluru?",
    answer:
      "Yes. Alongside property discovery and side-by-side comparison, our advisory desk coordinates pre-approved bank home loans (SBI, HDFC, ICICI, Axis) and turnkey residential interior design across Bengaluru.",
  },
];

export default async function HomePage() {
  const [
    featuredProjects,
    allPublishedProjects,
    localities,
    builders,
    blogPosts,
    testimonials,
  ] = await Promise.all([
    prisma.project.findMany({
      where: {
        publishStatus: "PUBLISHED",
        city: { slug: "bangalore" },
        OR: [{ isFeatured: true }, { status: { in: ["PRE_LAUNCH", "NEW_LAUNCH"] } }],
      },
      include: {
        builder: { select: { name: true, slug: true } },
        city: { select: { name: true, slug: true } },
        locality: { select: { name: true, slug: true } },
      },
      orderBy: [{ isFeatured: "desc" }, { homepageOrder: "asc" }],
      take: 6,
    }),
    prisma.project.findMany({
      where: { publishStatus: "PUBLISHED", city: { slug: "bangalore" } },
      include: {
        builder: { select: { name: true, slug: true } },
        city: { select: { name: true, slug: true } },
        locality: { select: { name: true, slug: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.locality.findMany({
      where: { city: { slug: "bangalore" } },
      include: {
        city: { select: { name: true, slug: true } },
        _count: { select: { projects: true } },
      },
      orderBy: [{ isFeatured: "desc" }, { displayOrder: "asc" }],
    }),
    prisma.builder.findMany({
      where: { isFeatured: true },
      include: { _count: { select: { projects: true } } },
      orderBy: { completedProjectsCount: "desc" },
    }),
    prisma.blogPost.findMany({
      where: { publishStatus: "PUBLISHED" },
      orderBy: { publishedAt: "desc" },
      take: 3,
    }),
    prisma.testimonial.findMany({
      where: { isFeatured: true },
      take: 4,
    }),
  ]);

  const localityOptions = localities.map((l) => ({
    name: l.name,
    slug: l.slug,
    citySlug: l.city.slug,
  }));

  const featuredLocalities = localities.slice(0, 8);
  const recentProjects = allPublishedProjects.slice(0, 3);
  const faqJsonLd = buildFaqJsonLd(BANGALORE_FAQS);
  const featuredListJsonLd = buildItemListJsonLd(
    "Featured Curated Projects in Bengaluru",
    featuredProjects.map((p) => ({
      name: p.title,
      url: `/projects/${p.slug}`,
      image: safeJsonParse<string[]>(p.images, ["/images/hero-luxury-residence.jpg"])[0],
    }))
  );

  const propertyTypeCards = [
    {
      label: "Luxury Apartments",
      sub: "2, 3 & 4 BHK Sky Residences",
      href: "/projects?city=bangalore&category=APARTMENT",
      icon: Building2,
    },
    {
      label: "Signature Villas",
      sub: "North & East Bangalore Estates",
      href: "/projects?city=bangalore&category=VILLA",
      icon: Sparkles,
    },
    {
      label: "Plotted Developments",
      sub: "BMRDA / RERA Villa Plots",
      href: "/projects?city=bangalore&category=PLOT",
      icon: Compass,
    },
    {
      label: "Pre-Launch Priority",
      sub: "Early EOI & Indicative Access",
      href: "/upcoming-projects",
      icon: ShieldCheck,
    },
    {
      label: "Commercial & Offices",
      sub: "Grade-A Yield Assets",
      href: "/projects?city=bangalore&category=COMMERCIAL",
      icon: Landmark,
    },
    {
      label: "Resale & Rentals",
      sub: "Verified Ready Homes",
      href: "/properties",
      icon: Scale,
    },
  ];

  const serviceIcons = [Landmark, Paintbrush, ShieldCheck, Globe2, Compass, Building2];

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([faqJsonLd, featuredListJsonLd]) }}
      />

      {/* 1. HERO SECTION */}
      <section className="relative bg-[#121216] text-[#FAF8F5] overflow-hidden">
        <div className="absolute inset-0">
          <Image
            src="/images/hero-luxury-residence.jpg"
            alt="Luxury apartments, villas, and upcoming projects in Bengaluru by Moksha Realty"
            fill
            priority
            className="object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#121216]/85 via-[#121216]/65 to-[#121216]" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-14 sm:pt-20 sm:pb-24 space-y-8 sm:space-y-10">
          <div className="max-w-3xl space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-[#C8A46B]/40 backdrop-blur-md text-[11px] sm:text-xs text-[#E7CFA4] tracking-wider uppercase font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-[#C8A46B] shrink-0" />
              Karnataka RERA-Transparent Advisory · Bengaluru
            </div>

            <h1 className="font-display text-3xl sm:text-5xl lg:text-[64px] font-semibold leading-[1.08] tracking-tight text-white">
              {BRAND.tagline}
            </h1>

            <p className="text-sm sm:text-lg text-[#D7D1C7] max-w-2xl leading-relaxed">
              Bengaluru&apos;s curated real estate discovery platform for RERA-verified apartments, gated villas, BMRDA plots, and upcoming launches across Whitefield, Sarjapur Road, Hebbal &amp; Devanahalli—guided personally by{" "}
              <span className="text-[#E7CFA4] font-medium">{BRAND.advisorName}</span>.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/upcoming-projects"
                className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 rounded-full bg-[#C8A46B] text-[#121216] text-xs sm:text-sm font-semibold hover:bg-[#D7B67E] transition"
              >
                Explore Bangalore Pre-Launch
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/bangalore"
                className="px-5 py-3 rounded-full border border-white/25 bg-white/5 text-xs sm:text-sm font-medium text-white hover:border-[#C8A46B] transition"
              >
                All 11 Bengaluru Localities
              </Link>
            </div>
          </div>

          {/* Search Widget */}
          <HeroSearchWidget localities={localityOptions} />

          {/* Trust Stats Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2 border-t border-white/10 text-xs sm:text-sm">
            <div>
              <p className="font-display text-2xl sm:text-3xl font-semibold text-[#E7CFA4]">11+</p>
              <p className="text-[#B7B0A4]">Bengaluru Micro-Markets Covered</p>
            </div>
            <div>
              <p className="font-display text-2xl sm:text-3xl font-semibold text-[#E7CFA4]">Tier-1</p>
              <p className="text-[#B7B0A4]">Prestige, Sobha, Brigade &amp; Godrej</p>
            </div>
            <div>
              <p className="font-display text-2xl sm:text-3xl font-semibold text-[#E7CFA4]">100%</p>
              <p className="text-[#B7B0A4]">Karnataka RERA &amp; Price Clarity</p>
            </div>
            <div>
              <p className="font-display text-2xl sm:text-3xl font-semibold text-[#E7CFA4]">End-to-End</p>
              <p className="text-[#B7B0A4]">Discovery, Loans, Legal &amp; Interiors</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FEATURED UPCOMING & PRE-LAUNCH PROJECTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#8A6D3B] font-semibold">
              Curated Bengaluru Portfolio
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#141418] mt-1">
              Featured &amp; Upcoming Projects in Bangalore
            </h2>
            <p className="text-sm text-[#5D5850] mt-1.5 max-w-2xl">
              Explore RERA-verified launches and early-access pre-launch opportunities across East, North, and South Bengaluru. Indicative prices and RERA statuses are transparently labelled.
            </p>
          </div>
          <Link
            href="/projects"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#141418] hover:text-[#9D7A42] shrink-0"
          >
            View All Bangalore Projects
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredProjects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </section>

      {/* 3. BROWSE BY PROPERTY TYPE */}
      <section className="bg-[#F3EFE8] border-y border-[#E6DFD3] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs uppercase tracking-[0.22em] text-[#8A6D3B] font-semibold">
              Tailored Discovery
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#141418] mt-1">
              Browse Bengaluru Properties by Category
            </h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {propertyTypeCards.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className="luxury-card rounded-2xl p-5 flex flex-col justify-between gap-4 group"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#FAF8F5] border border-[#E6DFD3] text-[#141418] flex items-center justify-center group-hover:bg-[#121216] group-hover:text-[#C8A46B] transition">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm text-[#141418] group-hover:text-[#9D7A42] transition">
                      {item.label}
                    </h3>
                    <p className="text-xs text-[#6E685F] mt-1">{item.sub}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. EXPLORE BENGALURU LOCALITIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#8A6D3B] font-semibold">
              Bangalore Micro-Market Intelligence
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#141418] mt-1">
              Explore Top Bengaluru Corridors
            </h2>
            <p className="text-sm text-[#5D5850] mt-1.5">
              Inspect ₹/sq.ft price benchmarks, Namma Metro connectivity, IT parks, and verified listings by neighborhood.
            </p>
          </div>
          <Link
            href="/bangalore"
            className="px-4 py-2 rounded-full border border-[#E6DFD3] bg-white text-xs font-semibold hover:border-[#C8A46B] shrink-0 self-start sm:self-auto"
          >
            All 11 Bengaluru Localities →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featuredLocalities.map((loc) => (
            <Link
              key={loc.id}
              href={`/bangalore/${loc.slug}`}
              className="luxury-card rounded-2xl overflow-hidden group flex flex-col"
            >
              <div className="relative h-36 bg-[#1C1C22]">
                <Image
                  src={loc.image}
                  alt={`Flats and projects in ${loc.name}, Bengaluru`}
                  fill
                  className="object-cover group-hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between">
                  <div>
                    <span className="text-[10px] uppercase tracking-widest text-[#E7CFA4] font-semibold">
                      Bengaluru
                    </span>
                    <h3 className="font-display text-xl font-semibold text-white">
                      {loc.name}
                    </h3>
                  </div>
                  <span className="text-[11px] bg-white/15 backdrop-blur-md text-white px-2 py-0.5 rounded-full">
                    {loc._count.projects} Projects
                  </span>
                </div>
              </div>
              <div className="p-4 space-y-1.5 flex-1 flex flex-col justify-between">
                <p className="text-xs font-semibold text-[#8A6D3B]">{loc.avgPricePerSqft}</p>
                <p className="text-xs text-[#5D5850] line-clamp-2">{loc.appreciationNote}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. INTERACTIVE MAPLIBRE + OPENFREEMAP DISCOVERY */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#8A6D3B] font-semibold">
              Interactive Map Discovery
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#141418] mt-1">
              Explore Bengaluru Projects on the Map
            </h2>
          </div>
          <Link
            href="/projects?view=map"
            className="text-sm font-semibold text-[#141418] hover:text-[#9D7A42] inline-flex items-center gap-1"
          >
            Filter &amp; Compare on Map <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <BengaluruMapLibre projects={allPublishedProjects} />
      </section>

      {/* 6. RECOMMENDED BUILDERS & DEVELOPERS */}
      <section className="bg-[#121216] text-[#FAF8F5] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-[#C8A46B] font-semibold">
                Developer Alliances
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white mt-1">
                Top Bengaluru Builders We Advise On
              </h2>
            </div>
            <Link
              href="/projects"
              className="text-xs font-semibold text-[#E7CFA4] hover:underline"
            >
              Browse by Developer →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {builders.map((builder) => (
              <Link
                key={builder.id}
                href={`/builders/${builder.slug}`}
                className="p-5 rounded-2xl bg-[#1C1C22] border border-[#2D2D36] hover:border-[#C8A46B] transition space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-xl font-semibold text-[#E7CFA4]">
                    {builder.name}
                  </span>
                  <span className="text-[11px] text-[#9E978B]">Est. {builder.establishedYear}</span>
                </div>
                <p className="text-xs text-[#CFC9BE] line-clamp-2">{builder.description}</p>
                <div className="pt-2 border-t border-[#2A2A32] flex items-center justify-between text-[11px] text-[#B7B0A4]">
                  <span>{builder.completedProjectsCount}+ Projects Delivered</span>
                  <span className="text-[#C8A46B] font-medium">{builder.headquarters}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7. RECENTLY ADDED PROJECTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#8A6D3B] font-semibold">
              Latest Additions
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#141418] mt-1">
              Recently Added in Bengaluru
            </h2>
          </div>
          <Link href="/properties" className="text-sm font-semibold text-[#8A6D3B] hover:underline shrink-0">
            Explore Resale &amp; Rentals →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {recentProjects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </section>

      {/* 8. WHY CHOOSE MOKSHA REALTY & SERVICES */}
      <section className="bg-[#F3EFE8] border-y border-[#E6DFD3] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-14">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            <div className="lg:col-span-1 space-y-3">
              <p className="text-xs uppercase tracking-[0.22em] text-[#8A6D3B] font-semibold">
                The Moksha Standard
              </p>
              <h2 className="font-display text-3xl font-semibold text-[#141418]">
                Why Bangalore Buyers Choose Us
              </h2>
              <p className="text-sm text-[#5D5850]">
                Unlike generic classifieds, every Bengaluru listing is vetted for Karnataka RERA clarity, pricing honesty, and long-term livability.
              </p>
            </div>
            {[
              {
                title: "Verified RERA Distinction",
                desc: "We keep Agent RERA and Project RERA strictly separate and never claim unverified pre-launch projects are RERA-registered.",
              },
              {
                title: "Indicative vs. Confirmed Clarity",
                desc: "Every price tag clearly states whether it is indicative EOI pricing or a confirmed developer cost sheet.",
              },
              {
                title: "Advisor-Led Shortlisting",
                desc: "Save & compare up to 3 Bangalore projects side-by-side, then walk through floor plans and sunlight orientation with Neelima.",
              },
            ].map((pillar) => (
              <div
                key={pillar.title}
                className="bg-white border border-[#E6DFD3] rounded-2xl p-6 space-y-2.5"
              >
                <CheckCircle2 className="w-6 h-6 text-[#C8A46B]" />
                <h3 className="font-display text-xl font-semibold text-[#141418]">
                  {pillar.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#5D5850] leading-relaxed">
                  {pillar.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.22em] text-[#8A6D3B] font-semibold">
                  End-to-End Advisory
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#141418] mt-1">
                  Integrated Real Estate Services
                </h2>
              </div>
              <Link
                href="/services/home-loans"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#121216] text-[#FAF8F5] text-xs font-semibold self-start sm:self-auto"
              >
                Try Home Loan EMI Calculator →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {SERVICES_DATA.map((service, idx) => {
                const Icon = serviceIcons[idx % serviceIcons.length];
                return (
                  <Link
                    key={service.slug}
                    href={`/services/${service.slug}`}
                    className="luxury-card rounded-2xl p-6 space-y-3 group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-[#FAF8F5] border border-[#E6DFD3] flex items-center justify-center text-[#8A6D3B] group-hover:bg-[#121216] group-hover:text-[#C8A46B] transition">
                        <Icon className="w-5 h-5" />
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#8A8377] group-hover:text-[#121216] group-hover:translate-x-1 transition" />
                    </div>
                    <h3 className="font-display text-xl font-semibold text-[#141418]">
                      {service.shortTitle}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#5D5850] leading-relaxed">
                      {service.summary}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 9. NEELIMA GUPTA PROFILE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-[#121216] text-[#FAF8F5] rounded-3xl overflow-hidden border border-[#C8A46B]/30 grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 relative min-h-[360px]">
            <Image
              src="/images/advisor-neelima-portrait.jpg"
              alt="Neelima Gupta — Principal Realtor, Moksha Realty Bengaluru"
              fill
              className="object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#121216] via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[#121216]/90" />
          </div>

          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center gap-6">
            <div className="space-y-3">
              <p className="text-xs uppercase tracking-[0.24em] text-[#C8A46B] font-semibold">
                Meet Your Principal Advisor
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">
                {BRAND.advisorName} · {BRAND.name}
              </h2>
              <p className="text-sm sm:text-base text-[#D7D1C7] leading-relaxed">
                Whether you are shortlisting your family home in Whitefield, exploring pre-launch apartments on Sarjapur Road, evaluating courtyard villas in Devanahalli, or investing from overseas, you receive direct, unhurried counsel—from site comparison and Karnataka RERA due diligence through home loans and bespoke interiors.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#1C1C22] border border-[#2C2C35] rounded-2xl p-4">
              <div>
                <span className="text-[#9E978B] block">Direct Phone &amp; WhatsApp</span>
                <span className="text-white font-semibold text-sm">{BRAND.phoneDisplay}</span>
              </div>
              <div>
                <span className="text-[#9E978B] block">Karnataka Agent RERA</span>
                <span className="text-[#E7CFA4] font-mono text-[11px] break-all">
                  {BRAND.agentRera}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href={buildWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#C8A46B] text-[#121216] text-xs sm:text-sm font-semibold hover:bg-[#D6B57D] transition"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp Neelima
              </a>
              <a
                href={BRAND.phoneHref}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-white/25 text-white text-xs sm:text-sm font-semibold hover:border-[#C8A46B] transition"
              >
                <Phone className="w-4 h-4 text-[#C8A46B]" />
                Call {BRAND.phoneDisplay}
              </a>
              <Link
                href="/about"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-[#E7CFA4] text-xs sm:text-sm font-medium hover:underline"
              >
                Read Advisory Story →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 10. TESTIMONIALS, BLOGS, BENGALURU FAQs & ENQUIRY */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16 space-y-16">
        <div className="space-y-6">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs uppercase tracking-[0.22em] text-[#8A6D3B] font-semibold">
              Client Stories
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#141418] mt-1">
              Trusted by Bengaluru Homebuyers &amp; NRIs
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {testimonials.map((t) => (
              <div
                key={t.id}
                className="bg-white border border-[#E6DFD3] rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex gap-0.5 text-[#C8A46B]">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <p className="text-xs sm:text-sm text-[#3A3732] leading-relaxed italic">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>
                <div className="pt-3 border-t border-[#F0EAE0]">
                  <p className="font-semibold text-sm text-[#141418]">{t.clientName}</p>
                  <p className="text-[11px] text-[#6E685F]">
                    {t.clientRole} · {t.city}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Buying Guides */}
        <div className="space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-[#8A6D3B] font-semibold">
                Editorial Intelligence
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#141418] mt-1">
                Bengaluru Buying Guides &amp; RERA Reports
              </h2>
            </div>
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#141418] hover:text-[#9D7A42] shrink-0"
            >
              <BookOpen className="w-4 h-4" />
              All Articles
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {blogPosts.map((post) => (
              <Link
                key={post.id}
                href={`/blog/${post.slug}`}
                className="luxury-card rounded-2xl overflow-hidden flex flex-col group"
              >
                <div className="relative h-44 bg-[#1C1C22]">
                  <Image
                    src={post.coverImage}
                    alt={post.title}
                    fill
                    className="object-cover group-hover:scale-105 transition duration-500"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8A6D3B]">
                      {post.category}
                    </span>
                    <h3 className="font-display text-xl font-semibold text-[#141418] group-hover:text-[#9D7A42] transition leading-snug">
                      {post.title}
                    </h3>
                    <p className="text-xs text-[#5D5850] line-clamp-2">{post.excerpt}</p>
                  </div>
                  <div className="text-[11px] text-[#8A8377] flex items-center justify-between pt-2 border-t border-[#F0EAE0]">
                    <span>By {post.authorName}</span>
                    <span>{post.readTimeMinutes} min read</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Bengaluru Homebuyer FAQs (Structured for Google Rich Snippets & AI Search) */}
        <div className="bg-white border border-[#E6DFD3] rounded-3xl p-6 sm:p-10 space-y-6">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-[0.22em] text-[#8A6D3B] font-semibold flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4" />
              Bangalore Homebuyer FAQ
            </p>
            <h2 className="font-display text-3xl font-semibold text-[#141418]">
              Frequently Asked Questions About Buying Property in Bengaluru
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {BANGALORE_FAQS.map((faq) => (
              <div key={faq.question} className="space-y-2 p-5 rounded-2xl bg-[#FAF8F5] border border-[#EFE9DF]">
                <h3 className="font-semibold text-sm sm:text-base text-[#141418]">
                  {faq.question}
                </h3>
                <p className="text-xs sm:text-sm text-[#5D5850] leading-relaxed">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Consultation Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-[#F3EFE8] border border-[#E6DFD3] rounded-3xl p-6 sm:p-10">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs uppercase tracking-[0.22em] text-[#8A6D3B] font-semibold">
              Private Advisory
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#141418]">
              Looking for the Right Home in Bengaluru?
            </h2>
            <p className="text-sm text-[#5D5850] leading-relaxed">
              Share your budget, preferred Bangalore micro-market, and timeline. Receive a tailored shortlist of 3–4 Karnataka RERA-checked projects with floor-plan comparisons—zero spam calls.
            </p>
            <div className="space-y-2 text-xs text-[#4A453E]">
              <p className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#C8A46B]" />
                {BRAND.address}
              </p>
            </div>
          </div>
          <div className="lg:col-span-7">
            <EnquiryForm source="HOMEPAGE_CONSULTATION" sourcePage="/" />
          </div>
        </div>
      </section>
    </div>
  );
}
