"use client";

import React from "react";
import Link from "next/link";
import { Heart, Bookmark, Trash2 } from "lucide-react";
import { useUserPreferences } from "./UserPreferencesProvider";
import { ProjectCard, ProjectCardData } from "./ProjectCard";

export function SavedWishlistClient({ allProjects }: { allProjects: ProjectCardData[] }) {
  const { savedProjectIds, savedSearches, removeSavedSearch } = useUserPreferences();

  const savedProjects = allProjects.filter((p) => savedProjectIds.includes(p.id));

  return (
    <div className="space-y-12">
      {/* Saved Projects */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141418] flex items-center gap-2">
            <Heart className="w-5 h-5 text-[#B78478]" />
            Saved Projects ({savedProjects.length})
          </h2>
          <Link href="/projects" className="text-xs font-semibold text-[#8A6D3B] hover:underline">
            Explore More →
          </Link>
        </div>

        {savedProjects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedProjects.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        ) : (
          <div className="bg-white border border-[#E6DFD3] rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm text-[#5D5850]">
              You haven&apos;t saved any projects yet. Tap the heart icon on any project to build your shortlist.
            </p>
            <Link
              href="/projects"
              className="inline-flex px-5 py-2 rounded-full bg-[#121216] text-white text-xs font-semibold"
            >
              Browse Curated Projects
            </Link>
          </div>
        )}
      </section>

      {/* Saved Searches */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141418] flex items-center gap-2">
          <Bookmark className="w-5 h-5 text-[#C8A46B]" />
          Saved Searches ({savedSearches.length})
        </h2>

        {savedSearches.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedSearches.map((s) => (
              <div
                key={s.id}
                className="bg-white border border-[#E6DFD3] rounded-2xl p-4 flex items-center justify-between gap-3"
              >
                <Link href={s.url} className="space-y-1 flex-1">
                  <p className="text-sm font-semibold text-[#141418] hover:text-[#9D7A42]">
                    {s.label}
                  </p>
                  <p className="text-[11px] text-[#6E685F]">
                    Saved {new Date(s.createdAt).toLocaleDateString("en-IN")}
                  </p>
                </Link>
                <button
                  type="button"
                  onClick={() => removeSavedSearch(s.id)}
                  aria-label="Remove saved search"
                  className="p-2 text-[#8A8377] hover:text-rose-700"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-[#E6DFD3] rounded-2xl p-6 text-sm text-[#5D5850]">
            Use &ldquo;Save Search&rdquo; on the Projects filter bar to bookmark your preferred city, locality, and budget criteria.
          </div>
        )}
      </section>
    </div>
  );
}
