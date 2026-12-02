import React from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { buildPageMetadata } from "@/lib/seo";
import { CompareClient } from "@/components/CompareClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Compare Bengaluru Projects Side-by-Side | Moksha Realty",
  description:
    "Compare up to three residential or commercial projects in Bengaluru across pricing, configurations, Karnataka RERA verification, possession, and landmarks.",
  path: "/compare",
  imageAlt: "Compare Bengaluru Real Estate Projects Side-by-Side",
});

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  const { ids } = await searchParams;
  const initialIds = ids ? ids.split(",").filter(Boolean).slice(0, 3) : [];

  const allProjects = await prisma.project.findMany({
    where: { publishStatus: "PUBLISHED" },
    include: {
      builder: { select: { name: true } },
      city: { select: { name: true } },
      locality: { select: { name: true } },
    },
    orderBy: [{ isFeatured: "desc" }, { title: "asc" }],
  });

  // Default first 2 featured projects if none provided & user hasn't picked yet
  const fallbackIds =
    initialIds.length > 0 ? initialIds : allProjects.slice(0, 2).map((p) => p.id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.22em] text-[#8A6D3B] font-semibold">
          Decide With Clarity
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#141418]">
          Side-by-Side Project Comparison
        </h1>
      </div>
      <CompareClient allProjects={allProjects} initialIds={fallbackIds} />
    </div>
  );
}
