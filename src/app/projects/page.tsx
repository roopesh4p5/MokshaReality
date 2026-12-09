import React, { Suspense } from "react";
import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { buildPageMetadata } from "@/lib/seo";
import { buildPaginationMeta, parsePaginationParams } from "@/lib/pagination";
import { ProjectCard } from "@/components/ProjectCard";
import { ProjectFiltersBar } from "@/components/ProjectFiltersBar";
import { BengaluruMapLibre } from "@/components/BengaluruMapLibre";
import { EnquiryForm } from "@/components/EnquiryForm";
import { UrlPaginationControls } from "@/components/UrlPaginationControls";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Flats, Villas & Curated Projects in Bengaluru (Bangalore)",
  description:
    "Browse Karnataka RERA-verified apartments, luxury villas, plotted developments, and upcoming pre-launch projects in Whitefield, Sarjapur Road, Hebbal, Devanahalli, and Kanakapura Road.",
  path: "/projects",
  imageAlt: "Curated Bengaluru Residential & Commercial Projects — Moksha Realty",
});

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const { page, limit, q } = parsePaginationParams(sp);
  const citySlug = sp.city;
  const localitySlug = sp.locality;
  const category = sp.category;
  const status = sp.status;
  const bhk = sp.bhk;
  const maxPrice = sp.maxPrice ? Number(sp.maxPrice) : undefined;
  const rera = sp.rera;
  const sort = sp.sort || "featured";
  const view = sp.view || "list";

  const where: Prisma.ProjectWhereInput = { publishStatus: "PUBLISHED" };
  if (citySlug) where.city = { slug: citySlug };
  if (localitySlug) where.locality = { slug: localitySlug };
  if (category) where.category = category;
  if (status) where.status = status;
  if (rera === "VERIFIED") where.reraStatus = "VERIFIED";
  if (maxPrice) where.priceMinLakhs = { lte: maxPrice };
  if (bhk) where.bhkTags = { contains: bhk, mode: "insensitive" };
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { address: { contains: q, mode: "insensitive" } },
      { builder: { name: { contains: q, mode: "insensitive" } } },
      { locality: { name: { contains: q, mode: "insensitive" } } },
    ];
  }

  let orderBy: Prisma.ProjectOrderByWithRelationInput[] = [
    { isFeatured: "desc" },
    { homepageOrder: "asc" },
  ];
  if (sort === "price_asc") orderBy = [{ priceMinLakhs: "asc" }];
  if (sort === "price_desc") orderBy = [{ priceMinLakhs: "desc" }];
  if (sort === "newest") orderBy = [{ createdAt: "desc" }];

  const totalProjects = await prisma.project.count({ where });
  const pagination = buildPaginationMeta({ page, limit, total: totalProjects });
  const skip = (pagination.page - 1) * pagination.limit;

  const [projects, localities] = await Promise.all([
    prisma.project.findMany({
      where,
      include: {
        builder: { select: { name: true, slug: true } },
        city: { select: { name: true, slug: true } },
        locality: { select: { name: true, slug: true } },
      },
      orderBy,
      skip: view === "map" ? 0 : skip,
      take: view === "map" ? 200 : pagination.limit,
    }),
    prisma.locality.findMany({
      include: { city: { select: { slug: true, name: true } } },
      orderBy: { name: "asc" },
    }),
  ]);

  const localityOptions = localities.map((l) => ({
    name: `${l.name} (${l.city.name})`,
    slug: l.slug,
    citySlug: l.city.slug,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.22em] text-[#8A6D3B] font-semibold">
          Curated Discovery
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#141418]">
          Luxury Residences &amp; Developments in Bengaluru
        </h1>
        <p className="text-sm text-[#5D5850] max-w-2xl">
          Filter across East, North, and South Bangalore micro-markets and compare up to 3 projects side-by-side.
        </p>
      </div>

      <Suspense fallback={<div className="h-28 rounded-2xl bg-white border border-[#E6DFD3]" />}>
        <ProjectFiltersBar localities={localityOptions} basePath="/projects" />
      </Suspense>

      <div className="flex items-center justify-between text-xs text-[#6E685F]">
        <span>
          Showing <strong className="text-[#141418]">{projects.length}</strong> of{" "}
          <strong className="text-[#141418]">{totalProjects}</strong> curated project
          {totalProjects === 1 ? "" : "s"}
        </span>
        <span>All indicative prices &amp; pending RERA projects are explicitly marked</span>
      </div>

      {view === "map" ? (
        <BengaluruMapLibre projects={projects} />
      ) : projects.length > 0 ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
          <Suspense fallback={null}>
            <UrlPaginationControls
              pagination={pagination}
              basePath="/projects"
              itemLabel="projects"
            />
          </Suspense>
        </div>
      ) : (
        <div className="bg-white border border-[#E6DFD3] rounded-2xl p-10 text-center space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#141418]">
            No Exact Matches Found
          </h2>
          <p className="text-sm text-[#5D5850] max-w-lg mx-auto">
            Many private off-market or pre-launch inventories are shared directly upon request. Let Neelima curate a custom shortlist for your criteria.
          </p>
          <div className="max-w-xl mx-auto text-left pt-4">
            <EnquiryForm source="PROJECT_SEARCH_EMPTY" sourcePage="/projects" compact />
          </div>
        </div>
      )}
    </div>
  );
}
