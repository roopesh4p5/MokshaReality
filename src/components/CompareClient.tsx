"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Scale, Plus, X, ShieldCheck, MessageCircle } from "lucide-react";
import { useUserPreferences } from "./UserPreferencesProvider";
import {
  PROJECT_STATUS_META,
  RERA_STATUS_LABELS,
  buildWhatsAppUrl,
  safeJsonParse,
} from "@/lib/constants";
import { EnquiryForm } from "./EnquiryForm";
import { ProjectImagePlaceholder } from "./ProjectImagePlaceholder";

export interface ComparableProject {
  id: string;
  title: string;
  slug: string;
  priceDisplay: string;
  priceQualifier: string;
  configurations: string;
  status: string;
  totalLandArea: string | null;
  areaMinSqft: number | null;
  areaMaxSqft: number | null;
  possessionDate: string | null;
  reraNumber: string | null;
  reraStatus: string;
  amenities: string;
  images: string;
  nearbyLandmarks: string;
  builder: { name: string };
  city: { name: string };
  locality: { name: string };
}

export function CompareClient({
  allProjects,
  initialIds,
}: {
  allProjects: ComparableProject[];
  initialIds: string[];
}) {
  const { compareProjectIds, toggleCompareProject, clearCompare } = useUserPreferences();
  const [showAdviceForm, setShowAdviceForm] = useState(false);

  const activeIds = compareProjectIds.length > 0 ? compareProjectIds : initialIds;
  const selectedProjects = useMemo(
    () =>
      activeIds
        .map((id) => allProjects.find((p) => p.id === id))
        .filter((p): p is ComparableProject => Boolean(p))
        .slice(0, 3),
    [activeIds, allProjects]
  );

  function handleSelectAdd(projectId: string) {
    if (!projectId) return;
    toggleCompareProject(projectId);
  }

  return (
    <div className="space-y-8">
      {/* Selector Bar */}
      <div className="bg-white border border-[#E6DFD3] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Scale className="w-5 h-5 text-[#C8A46B]" />
          <div>
            <p className="text-sm font-semibold text-[#141418]">
              Select up to 3 Projects ({selectedProjects.length}/3)
            </p>
            <p className="text-xs text-[#6E685F]">
              Compare price qualifiers, configurations, possession, RERA status, and nearby landmarks.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedProjects.length < 3 && (
            <select
              value=""
              onChange={(e) => handleSelectAdd(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs font-medium"
            >
              <option value="">+ Add a project to compare...</option>
              {allProjects
                .filter((p) => !selectedProjects.some((sp) => sp.id === p.id))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.locality.name})
                  </option>
                ))}
            </select>
          )}
          {selectedProjects.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              className="px-3.5 py-2 rounded-full border border-[#E6DFD3] text-xs font-semibold text-[#5D5850] hover:text-[#141418]"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {selectedProjects.length === 0 ? (
        <div className="bg-white border border-[#E6DFD3] rounded-2xl p-12 text-center space-y-4">
          <Plus className="w-10 h-10 text-[#C8A46B] mx-auto" />
          <h2 className="font-display text-2xl font-semibold">No Projects Selected Yet</h2>
          <p className="text-sm text-[#5D5850] max-w-md mx-auto">
            Pick projects from the dropdown above or click the Compare icon on any Bengaluru project card.
          </p>
          <Link
            href="/projects"
            className="inline-flex px-5 py-2.5 rounded-full bg-[#121216] text-white text-xs font-semibold"
          >
            Browse Projects
          </Link>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto bg-white border border-[#E6DFD3] rounded-2xl shadow-sm">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-[#E6DFD3] bg-[#FAF8F5]">
                  <th className="p-4 text-xs uppercase tracking-wider text-[#8A6D3B] w-48 align-top">
                    Comparison Criteria
                  </th>
                  {selectedProjects.map((p) => {
                    const img = safeJsonParse<string[]>(p.images, [])[0];
                    return (
                      <th key={p.id} className="p-4 align-top w-64 border-l border-[#EFE9DF]">
                        <div className="space-y-2.5">
                          <div className="relative h-32 rounded-xl overflow-hidden bg-[#1C1C22]">
                            {img ? (
                              <Image src={img} alt={p.title} fill className="object-cover" />
                            ) : (
                              <ProjectImagePlaceholder title={p.title} />
                            )}
                            <button
                              type="button"
                              onClick={() => toggleCompareProject(p.id)}
                              aria-label="Remove from comparison"
                              className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <Link
                            href={`/projects/${p.slug}`}
                            className="font-display text-xl font-semibold text-[#141418] hover:text-[#9D7A42] block"
                          >
                            {p.title}
                          </Link>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE9DF] text-xs sm:text-sm">
                <tr>
                  <td className="p-4 font-semibold text-[#4A453E] bg-[#FAF8F5]/60">Developer</td>
                  {selectedProjects.map((p) => (
                    <td key={p.id} className="p-4 border-l border-[#EFE9DF] font-medium">
                      {p.builder.name}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#4A453E] bg-[#FAF8F5]/60">Location</td>
                  {selectedProjects.map((p) => (
                    <td key={p.id} className="p-4 border-l border-[#EFE9DF]">
                      {p.locality.name}, {p.city.name}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#4A453E] bg-[#FAF8F5]/60">
                    Price &amp; Qualifier
                  </td>
                  {selectedProjects.map((p) => (
                    <td key={p.id} className="p-4 border-l border-[#EFE9DF]">
                      <span className="font-semibold text-[#141418] block">{p.priceDisplay}</span>
                      <span className="text-[11px] uppercase tracking-wider text-[#8A6D3B]">
                        {p.priceQualifier}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#4A453E] bg-[#FAF8F5]/60">
                    Configurations
                  </td>
                  {selectedProjects.map((p) => (
                    <td key={p.id} className="p-4 border-l border-[#EFE9DF]">
                      {p.configurations}
                      {p.areaMinSqft && p.areaMaxSqft && (
                        <span className="block text-xs text-[#6E685F] mt-0.5">
                          {p.areaMinSqft} – {p.areaMaxSqft} sq.ft
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#4A453E] bg-[#FAF8F5]/60">
                    Total Land Area
                  </td>
                  {selectedProjects.map((p) => (
                    <td key={p.id} className="p-4 border-l border-[#EFE9DF]">
                      {p.totalLandArea || "Not Disclosed"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#4A453E] bg-[#FAF8F5]/60">
                    Stage &amp; Possession
                  </td>
                  {selectedProjects.map((p) => (
                    <td key={p.id} className="p-4 border-l border-[#EFE9DF]">
                      <span className="font-medium block">
                        {PROJECT_STATUS_META[p.status]?.label || p.status}
                      </span>
                      <span className="text-xs text-[#6E685F]">
                        {p.possessionDate || "TBA"}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#4A453E] bg-[#FAF8F5]/60">
                    Project RERA Status
                  </td>
                  {selectedProjects.map((p) => {
                    const r =
                      RERA_STATUS_LABELS[p.reraStatus] ||
                      RERA_STATUS_LABELS.PENDING_VERIFICATION;
                    return (
                      <td key={p.id} className="p-4 border-l border-[#EFE9DF]">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${r.tone}`}
                        >
                          <ShieldCheck className="w-3 h-3" />
                          {r.label}
                        </span>
                        {p.reraNumber && (
                          <span className="block font-mono text-[11px] text-[#5D5850] mt-1 break-all">
                            {p.reraNumber}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#4A453E] bg-[#FAF8F5]/60">Amenities</td>
                  {selectedProjects.map((p) => {
                    const list = safeJsonParse<string[]>(p.amenities, []);
                    return (
                      <td key={p.id} className="p-4 border-l border-[#EFE9DF] text-xs">
                        {list.slice(0, 6).join(" · ")}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#4A453E] bg-[#FAF8F5]/60">
                    Nearby Landmarks
                  </td>
                  {selectedProjects.map((p) => {
                    const list = safeJsonParse<
                      { name: string; distance: string }[]
                    >(p.nearbyLandmarks, []);
                    return (
                      <td key={p.id} className="p-4 border-l border-[#EFE9DF] text-xs space-y-1">
                        {list.slice(0, 3).map((l) => (
                          <div key={l.name}>
                            {l.name} ({l.distance})
                          </div>
                        ))}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>

          {/* Ask an Advisor CTA */}
          <div className="bg-[#121216] text-white rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#E7CFA4]">
                Need Help Choosing Between These Options?
              </h3>
              <p className="text-xs sm:text-sm text-[#D7D1C7]">
                Ask Neelima Gupta for floor-plan pros/cons, builder delivery insights, and total landed cost sheets.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowAdviceForm((v) => !v)}
                className="px-5 py-2.5 rounded-full bg-[#C8A46B] text-[#121216] text-xs font-semibold hover:bg-[#D6B57D]"
              >
                Ask an Advisor
              </button>
              <a
                href={buildWhatsAppUrl(
                  `Hello Neelima, I am comparing ${selectedProjects
                    .map((p) => p.title)
                    .join(" vs ")} on Moksha Realty and would like your advisory perspective.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-emerald-800 text-white text-xs font-semibold"
              >
                <MessageCircle className="w-4 h-4" />
                Discuss on WhatsApp
              </a>
            </div>
          </div>

          {showAdviceForm && (
            <EnquiryForm
              title="Ask Neelima About Your Shortlist"
              projectName={selectedProjects.map((p) => p.title).join(" vs ")}
              source="COMPARE_PAGE"
              sourcePage="/compare"
            />
          )}
        </>
      )}
    </div>
  );
}
