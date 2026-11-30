import React from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { SavedWishlistClient } from "@/components/SavedWishlistClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Saved Projects & Searches | Moksha Realty",
  description: "Review your shortlisted properties and saved search filters on Moksha Realty.",
  robots: { index: false, follow: true },
};

export default async function SavedPage() {
  const allProjects = await prisma.project.findMany({
    where: { publishStatus: "PUBLISHED" },
    include: {
      builder: { select: { name: true, slug: true } },
      city: { select: { name: true, slug: true } },
      locality: { select: { name: true, slug: true } },
    },
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.22em] text-[#8A6D3B] font-semibold">
          Your Shortlist
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#141418]">
          Saved Wishlist &amp; Searches
        </h1>
      </div>
      <SavedWishlistClient allProjects={allProjects} />
    </div>
  );
}
