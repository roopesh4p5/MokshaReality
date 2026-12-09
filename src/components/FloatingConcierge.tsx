"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Scale, X } from "lucide-react";
import { useUserPreferences } from "./UserPreferencesProvider";
import { AskNeelimaChat } from "./AskNeelimaChat";

export function FloatingConcierge() {
  const pathname = usePathname();
  const { compareProjectIds, clearCompare } = useUserPreferences();

  if (pathname?.startsWith("/app")) {
    return null;
  }

  return (
    <>
      {/* Compare Floating Tray */}
      {compareProjectIds.length > 0 && pathname !== "/compare" && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-1/2 sm:-translate-x-1/2 sm:w-auto z-40">
          <div className="bg-[#121216] text-[#FAF8F5] border border-[#C8A46B]/60 rounded-full px-5 py-2.5 shadow-2xl flex items-center justify-between sm:justify-center gap-4">
            <div className="flex items-center gap-2 text-xs sm:text-sm">
              <Scale className="w-4 h-4 text-[#C8A46B]" />
              <span>
                <strong>{compareProjectIds.length}</strong> / 3 projects selected to compare
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href={`/compare?ids=${compareProjectIds.join(",")}`}
                className="px-3.5 py-1.5 rounded-full bg-[#C8A46B] text-[#121216] text-xs font-semibold hover:bg-[#D5B57D] transition"
              >
                Compare Now
              </Link>
              <button
                type="button"
                onClick={clearCompare}
                aria-label="Clear comparison"
                className="p-1 text-[#9E978B] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ask Neelima AI Property Concierge */}
      <AskNeelimaChat />
    </>
  );
}
