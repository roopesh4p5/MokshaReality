import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, Sparkles } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { buildPageMetadata } from "@/lib/seo";
import { ProjectCard } from "@/components/ProjectCard";
import { EnquiryForm } from "@/components/EnquiryForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Upcoming & Pre-Launch Projects in Bengaluru (Bangalore)",
  description:
    "Explore priority pre-launch, new-launch, luxury, and high-appreciation upcoming residential developments in Whitefield, Sarjapur Road, Hebbal & North Bangalore with transparent indicative pricing.",
  path: "/upcoming-projects",
  image: "/images/project-whitefield-towers.jpg",
  imageAlt: "Upcoming & Pre-Launch Projects in Bengaluru — Moksha Realty",
});

export default async function UpcomingProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab = "all" } = await searchParams;

  const projects = await prisma.project.findMany({
    where: { publishStatus: "PUBLISHED" },
    include: {
      builder: { select: { name: true, slug: true } },
      city: { select: { name: true, slug: true } },
      locality: { select: { name: true, slug: true } },
    },
    orderBy: [{ homepageOrder: "asc" }, { createdAt: "desc" }],
  });

  const filtered = projects.filter((p) => {
    if (tab === "pre-launch") return p.status === "PRE_LAUNCH";
    if (tab === "new-launch") return p.status === "NEW_LAUNCH";
    if (tab === "under-construction") return p.status === "UNDER_CONSTRUCTION";
    if (tab === "ready") return p.status === "READY_TO_MOVE";
    if (tab === "luxury") return p.isLuxury;
    if (tab === "investment") return p.isInvestmentPick;
    return p.status === "PRE_LAUNCH" || p.status === "NEW_LAUNCH" || p.isInvestmentPick;
  });

  const tabs = [
    { id: "all", label: "Featured Upcoming" },
    { id: "pre-launch", label: "Pre-Launch (EOI)" },
    { id: "new-launch", label: "New Launch" },
    { id: "under-construction", label: "Under Construction" },
    { id: "ready", label: "Ready to Move" },
    { id: "luxury", label: "Luxury Collection" },
    { id: "investment", label: "Investment Picks" },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="bg-[#121216] text-[#FAF8F5] rounded-3xl p-7 sm:p-10 space-y-4 border border-[#C8A46B]/30">
        <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-[#C8A46B] font-semibold">
          <Sparkles className="w-4 h-4" />
          Early Access Collections
        </div>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-white">
          Upcoming &amp; Pre-Launch Projects in Bengaluru
        </h1>
        <p className="text-sm sm:text-base text-[#D7D1C7] max-w-3xl">
          Discover curated upcoming residential towers, gated villas, and luxury estates across Bangalore. Express priority interest early while keeping full clarity on Karnataka RERA approval status.
        </p>

        {/* Compliance Notice */}
        <div className="flex items-start gap-3 bg-[#1E1C1A] border border-amber-500/30 rounded-2xl p-4 text-xs text-amber-100/90">
          <AlertTriangle className="w-4 h-4 text-[#C8A46B] shrink-0 mt-0.5" />
          <p>
            <strong>Transparency Disclosure:</strong> Prices marked <em>Indicative</em> and projects with <em>RERA Pending</em> status reflect developer pre-launch briefs for informational evaluation only. Final unit allotments and binding agreements occur strictly after official state RERA registration.
          </p>
        </div>
      </div>

      {/* Collection Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Link
            key={t.id}
            href={`/upcoming-projects?tab=${t.id}`}
            className={`px-4 py-2 rounded-full text-xs font-semibold border transition ${
              tab === t.id
                ? "bg-[#121216] text-[#E7CFA4] border-[#121216]"
                : "bg-white text-[#4A453E] border-[#E6DFD3] hover:border-[#C8A46B]"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((p) => (
          <ProjectCard key={p.id} project={p} />
        ))}
      </div>

      <div className="pt-6">
        <EnquiryForm
          title="Get Priority Pre-Launch Dossiers"
          subtitle="Request upcoming launch price sheets and developer RERA status updates directly from Neelima Gupta."
          source="UPCOMING_PROJECTS_PAGE"
          sourcePage="/upcoming-projects"
        />
      </div>
    </div>
  );
}
