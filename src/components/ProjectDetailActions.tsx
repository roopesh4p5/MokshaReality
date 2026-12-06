"use client";

import React, { useState } from "react";
import {
  Heart,
  Scale,
  Download,
  CalendarClock,
  MessageCircle,
  Phone,
  CheckCircle2,
  X,
} from "lucide-react";
import { BRAND, buildProjectWhatsAppUrl } from "@/lib/constants";
import { useUserPreferences } from "./UserPreferencesProvider";
import { useDialog } from "./DialogProvider";

export function ProjectDetailActions({
  projectId,
  projectTitle,
  localityName,
  cityName,
  brochureUrl,
}: {
  projectId: string;
  projectTitle: string;
  localityName: string;
  cityName: string;
  brochureUrl: string;
}) {
  const { savedProjectIds, compareProjectIds, toggleSaveProject, toggleCompareProject } =
    useUserPreferences();
  const dialog = useDialog();

  const [visitOpen, setVisitOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [visitSuccess, setVisitSuccess] = useState(false);
  const [visitError, setVisitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isSaved = savedProjectIds.includes(projectId);
  const isCompared = compareProjectIds.includes(projectId);

  async function handleBookVisit(e: React.FormEvent) {
    e.preventDefault();
    setVisitError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          projectName: projectTitle,
          city: cityName,
          customerName,
          customerPhone,
          scheduledAt,
          sourcePage: `/projects/${projectId}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setVisitError(data.error || "Unable to schedule visit.");
      } else {
        setVisitSuccess(true);
      }
    } catch {
      setVisitError("Network error while booking visit.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2.5">
        <a
          href="#project-enquiry"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#121216] text-[#FAF8F5] text-xs sm:text-sm font-semibold hover:bg-[#272730] transition"
        >
          Enquire Now
        </a>

        <a
          href={buildProjectWhatsAppUrl(projectTitle, localityName)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-emerald-800 text-white text-xs sm:text-sm font-semibold hover:bg-emerald-900 transition"
        >
          <MessageCircle className="w-4 h-4" />
          WhatsApp
        </a>

        <a
          href={BRAND.phoneHref}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#E6DFD3] bg-white text-[#141418] text-xs sm:text-sm font-semibold hover:border-[#C8A46B]"
        >
          <Phone className="w-4 h-4 text-[#C8A46B]" />
          Call Neelima
        </a>

        <button
          type="button"
          onClick={() => {
            setVisitSuccess(false);
            setVisitOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#C8A46B] bg-[#FAF8F5] text-[#141418] text-xs sm:text-sm font-semibold hover:bg-[#F3EFE8]"
        >
          <CalendarClock className="w-4 h-4 text-[#8A6D3B]" />
          Schedule Site Visit
        </button>

        <a
          href={brochureUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#E6DFD3] bg-white text-[#141418] text-xs sm:text-sm font-semibold hover:border-[#C8A46B]"
        >
          <Download className="w-4 h-4 text-[#8A6D3B]" />
          Fact Sheet / Brochure
        </a>

        <button
          type="button"
          onClick={() => toggleSaveProject(projectId)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full border text-xs font-semibold transition ${
            isSaved
              ? "bg-[#B78478] text-white border-[#B78478]"
              : "bg-white text-[#141418] border-[#E6DFD3] hover:border-[#C8A46B]"
          }`}
        >
          <Heart className={`w-4 h-4 ${isSaved ? "fill-current" : ""}`} />
          {isSaved ? "Saved" : "Save"}
        </button>

        <button
          type="button"
          onClick={async () => {
            const res = toggleCompareProject(projectId);
            if (res.limitReached) {
              await dialog.alert({
                title: "Comparison Limit Reached",
                message: "You can compare up to 3 projects at once.",
                note: "Remove one project from your compare tray to add another.",
                tone: "info",
              });
            }
          }}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full border text-xs font-semibold transition ${
            isCompared
              ? "bg-[#C8A46B] text-[#121216] border-[#C8A46B]"
              : "bg-white text-[#141418] border-[#E6DFD3] hover:border-[#C8A46B]"
          }`}
        >
          <Scale className="w-4 h-4" />
          {isCompared ? "Comparing" : "Compare"}
        </button>
      </div>

      {/* Site Visit Modal */}
      {visitOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-[#E6DFD3] rounded-2xl max-w-md w-full p-6 space-y-4 relative shadow-2xl">
            <button
              type="button"
              onClick={() => setVisitOpen(false)}
              className="absolute top-4 right-4 text-[#6E685F] hover:text-[#141418]"
            >
              <X className="w-5 h-5" />
            </button>

            {visitSuccess ? (
              <div className="text-center py-4 space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" />
                <h4 className="font-display text-2xl font-semibold">Site Visit Requested</h4>
                <p className="text-sm text-[#5D5850]">
                  We have scheduled your site tour request for <strong>{projectTitle}</strong>. Neelima&apos;s team will share the location pin and confirm shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setVisitOpen(false)}
                  className="px-5 py-2 rounded-full bg-[#121216] text-white text-xs font-semibold"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleBookVisit} className="space-y-4">
                <div>
                  <p className="text-xs uppercase tracking-widest text-[#8A6D3B] font-semibold">
                    Private Guided Tour
                  </p>
                  <h4 className="font-display text-2xl font-semibold text-[#141418]">
                    Schedule Site Visit
                  </h4>
                  <p className="text-xs text-[#5D5850] mt-1">{projectTitle}</p>
                </div>

                {visitError && (
                  <p className="text-xs text-rose-700 bg-rose-50 p-2.5 rounded-lg">
                    {visitError}
                  </p>
                )}

                <div>
                  <label className="block text-xs font-medium mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98XXX XXXXX"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Preferred Date &amp; Time *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-full bg-[#121216] text-white text-sm font-semibold hover:bg-[#26262E]"
                >
                  {submitting ? "Booking..." : "Confirm Site Visit Request"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
