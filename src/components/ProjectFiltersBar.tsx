"use client";

import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BookmarkPlus, LayoutGrid, Map as MapIcon, RotateCcw } from "lucide-react";
import { useUserPreferences } from "./UserPreferencesProvider";
import { useDialog } from "./DialogProvider";

interface FilterOption {
  name: string;
  slug: string;
  citySlug?: string;
}

export function ProjectFiltersBar({
  localities,
  basePath = "/projects",
}: {
  localities: FilterOption[];
  basePath?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { saveSearch } = useUserPreferences();
  const dialog = useDialog();

  const locality = searchParams.get("locality") || "";
  const category = searchParams.get("category") || "";
  const status = searchParams.get("status") || "";
  const bhk = searchParams.get("bhk") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const reraOnly = searchParams.get("rera") === "VERIFIED";
  const sort = searchParams.get("sort") || "featured";
  const view = searchParams.get("view") || "list";
  const q = searchParams.get("q") || "";

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    router.push(`${basePath}?${next.toString()}`);
  }

  async function handleSaveSearch() {
    const labelParts = [
      "Bengaluru",
      locality || "",
      bhk ? `${bhk} BHK` : "",
      status ? status.replace("_", " ") : "",
    ].filter(Boolean);
    saveSearch(labelParts.join(" · "), `${basePath}?${searchParams.toString()}`);
    await dialog.alert({
      title: "Search Saved",
      message: "Your current filter selection has been saved.",
      note: "View your saved searches anytime under Saved / Wishlist.",
      tone: "success",
    });
  }

  return (
    <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4 sm:p-5 space-y-4 shadow-sm">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        <input
          type="text"
          defaultValue={q}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              updateParam("q", (e.target as HTMLInputElement).value.trim());
            }
          }}
          placeholder="Keyword / Project (Enter)"
          className="px-3 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs sm:text-sm focus:outline-none focus:border-[#C8A46B]"
        />

        <select
          value={locality}
          onChange={(e) => updateParam("locality", e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs sm:text-sm focus:outline-none focus:border-[#C8A46B]"
        >
          <option value="">All Bengaluru Localities</option>
          {localities.map((l) => (
            <option key={l.slug} value={l.slug}>
              {l.name}
            </option>
          ))}
        </select>

        <select
          value={category}
          onChange={(e) => updateParam("category", e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs sm:text-sm focus:outline-none focus:border-[#C8A46B]"
        >
          <option value="">All Property Types</option>
          <option value="APARTMENT">Apartments</option>
          <option value="VILLA">Luxury Villas</option>
          <option value="PLOT">Residential Plots</option>
          <option value="TOWNSHIP">Integrated Townships</option>
          <option value="COMMERCIAL">Commercial / Retail</option>
        </select>

        <select
          value={status}
          onChange={(e) => updateParam("status", e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs sm:text-sm focus:outline-none focus:border-[#C8A46B]"
        >
          <option value="">All Statuses</option>
          <option value="PRE_LAUNCH">Pre-Launch</option>
          <option value="NEW_LAUNCH">New Launch</option>
          <option value="UNDER_CONSTRUCTION">Under Construction</option>
          <option value="READY_TO_MOVE">Ready to Move</option>
        </select>

        <select
          value={bhk}
          onChange={(e) => updateParam("bhk", e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs sm:text-sm focus:outline-none focus:border-[#C8A46B]"
        >
          <option value="">Any BHK</option>
          <option value="2">2 BHK</option>
          <option value="2.5">2.5 BHK</option>
          <option value="3">3 BHK</option>
          <option value="3.5">3.5 BHK</option>
          <option value="4">4+ BHK</option>
        </select>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F0EAE0]">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={maxPrice}
            onChange={(e) => updateParam("maxPrice", e.target.value)}
            className="px-3 py-1.5 rounded-full border border-[#E2DAD0] bg-[#FAF8F5] text-xs font-medium"
          >
            <option value="">Any Budget</option>
            <option value="125">Up to ₹1.25 Cr</option>
            <option value="200">Up to ₹2 Cr</option>
            <option value="350">Up to ₹3.5 Cr</option>
            <option value="500">Up to ₹5 Cr</option>
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3A3732] cursor-pointer">
            <input
              type="checkbox"
              checked={reraOnly}
              onChange={(e) => updateParam("rera", e.target.checked ? "VERIFIED" : "")}
              className="accent-[#121216]"
            />
            RERA Verified Only
          </label>

          <select
            value={sort}
            onChange={(e) => updateParam("sort", e.target.value)}
            className="px-3 py-1.5 rounded-full border border-[#E2DAD0] bg-[#FAF8F5] text-xs font-medium"
          >
            <option value="featured">Sort: Recommended</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="newest">Newest Added</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSaveSearch}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#E6DFD3] text-xs font-medium hover:border-[#C8A46B]"
          >
            <BookmarkPlus className="w-3.5 h-3.5 text-[#8A6D3B]" />
            Save Search
          </button>

          <button
            type="button"
            onClick={() => router.push(basePath)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs text-[#6E685F] hover:text-[#121216]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>

          <div className="inline-flex rounded-full border border-[#E6DFD3] p-0.5 bg-[#FAF8F5]">
            <button
              type="button"
              onClick={() => updateParam("view", "list")}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${
                view !== "map" ? "bg-[#121216] text-white" : "text-[#5D5850]"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => updateParam("view", "map")}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${
                view === "map" ? "bg-[#121216] text-white" : "text-[#5D5850]"
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              Map
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
