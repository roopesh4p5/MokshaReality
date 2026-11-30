"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

interface LocalityOption {
  name: string;
  slug: string;
  citySlug: string;
}

export function HeroSearchWidget({
  localities,
}: {
  localities: LocalityOption[];
}) {
  const router = useRouter();
  const [locality, setLocality] = useState("");
  const [transaction, setTransaction] = useState("BUY");
  const [category, setCategory] = useState("");
  const [bhk, setBhk] = useState("");
  const [status, setStatus] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [q, setQ] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    params.set("city", "bangalore");
    if (locality) params.set("locality", locality);
    if (transaction) params.set("transaction", transaction);
    if (category) params.set("category", category);
    if (bhk) params.set("bhk", bhk);
    if (status) params.set("status", status);
    if (budgetMax) params.set("maxPrice", budgetMax);

    const target =
      transaction === "RENT" || transaction === "LEASE"
        ? `/properties?${params.toString()}`
        : `/projects?${params.toString()}`;
    router.push(target);
  }

  return (
    <form
      onSubmit={handleSearch}
      className="bg-white/95 backdrop-blur-md border border-[#E6DFD3] rounded-2xl p-4 sm:p-5 shadow-2xl space-y-3.5"
    >
      {/* Transaction tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#EFE9DF] pb-3">
        {[
          { val: "BUY", label: "Buy New / Pre-Launch" },
          { val: "RENT", label: "Rent in Bengaluru" },
          { val: "LEASE", label: "Commercial Lease" },
        ].map((tab) => (
          <button
            key={tab.val}
            type="button"
            onClick={() => setTransaction(tab.val)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
              transaction === tab.val
                ? "bg-[#121216] text-[#E7CFA4]"
                : "bg-[#FAF8F5] text-[#5D5850] hover:text-[#121216]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Search Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search Bangalore project, builder, or metro..."
          className="px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm text-[#1A1A1F] focus:outline-none focus:border-[#C8A46B]"
        />

        <select
          value={locality}
          onChange={(e) => setLocality(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm text-[#1A1A1F] focus:outline-none focus:border-[#C8A46B]"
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
          onChange={(e) => setCategory(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm text-[#1A1A1F] focus:outline-none focus:border-[#C8A46B]"
        >
          <option value="">All Property Types</option>
          <option value="APARTMENT">Apartments</option>
          <option value="VILLA">Luxury Villas</option>
          <option value="PLOT">Residential Plots</option>
          <option value="TOWNSHIP">Integrated Townships</option>
          <option value="COMMERCIAL">Commercial / Office</option>
        </select>
      </div>

      {/* Second Filter Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <select
          value={bhk}
          onChange={(e) => setBhk(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs sm:text-sm text-[#1A1A1F] focus:outline-none focus:border-[#C8A46B]"
        >
          <option value="">Any BHK</option>
          <option value="2">2 BHK</option>
          <option value="2.5">2.5 BHK</option>
          <option value="3">3 BHK</option>
          <option value="3.5">3.5 BHK</option>
          <option value="4">4+ BHK</option>
        </select>

        <select
          value={budgetMax}
          onChange={(e) => setBudgetMax(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs sm:text-sm text-[#1A1A1F] focus:outline-none focus:border-[#C8A46B]"
        >
          <option value="">Any Max Budget</option>
          <option value="125">Up to ₹1.25 Cr</option>
          <option value="200">Up to ₹2 Cr</option>
          <option value="350">Up to ₹3.5 Cr</option>
          <option value="500">Up to ₹5 Cr</option>
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs sm:text-sm text-[#1A1A1F] focus:outline-none focus:border-[#C8A46B]"
        >
          <option value="">Any Construction Status</option>
          <option value="PRE_LAUNCH">Pre-Launch</option>
          <option value="NEW_LAUNCH">New Launch</option>
          <option value="UNDER_CONSTRUCTION">Under Construction</option>
          <option value="READY_TO_MOVE">Ready to Move</option>
        </select>

        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#121216] text-[#FAF8F5] text-xs sm:text-sm font-semibold hover:bg-[#27272F] transition"
        >
          <Search className="w-4 h-4 text-[#C8A46B]" />
          Search Bengaluru
        </button>
      </div>
    </form>
  );
}
