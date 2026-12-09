"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Search, XCircle } from "lucide-react";
import { useToast } from "./ToastProvider";
import { PaginationControls } from "./PaginationControls";
import type { PaginationMeta } from "@/lib/pagination";

interface SubmissionRow {
  id: string;
  ownerName: string;
  ownerPhone: string;
  ownerEmail: string | null;
  city: string;
  locality: string;
  transactionType: string;
  propertyType: string;
  bhk: string | null;
  areaSqft: number;
  expectedPriceDisplay: string;
  description: string;
  documentsNote: string | null;
  status: string;
  createdAt: string;
}

export function AdminSubmissionsClient({
  initialSubmissions,
  initialPagination,
}: {
  initialSubmissions: SubmissionRow[];
  initialPagination: PaginationMeta;
}) {
  const toast = useToast();
  const [submissions, setSubmissions] = useState(initialSubmissions);
  const [pagination, setPagination] = useState<PaginationMeta>(initialPagination);
  const [loadingPage, setLoadingPage] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const requestIdRef = useRef(0);
  const hasMountedRef = useRef(false);

  const fetchSubmissionsPage = useCallback(
    async (opts: { page: number; limit: number; q: string; status: string }) => {
      const reqId = ++requestIdRef.current;
      setLoadingPage(true);
      try {
        const params = new URLSearchParams({
          page: String(opts.page),
          limit: String(opts.limit),
        });
        if (opts.q.trim()) params.set("q", opts.q.trim());
        if (opts.status !== "ALL") params.set("status", opts.status);

        const res = await fetch(`/api/owner-submissions?${params.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (reqId !== requestIdRef.current) return;
        setSubmissions(data.submissions || []);
        if (data.pagination) setPagination(data.pagination);
      } catch {
        toast.error("Network error", "Could not load owner submissions.");
      } finally {
        if (reqId === requestIdRef.current) setLoadingPage(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    const timer = setTimeout(() => {
      void fetchSubmissionsPage({
        page: 1,
        limit: pagination.limit,
        q: searchQuery,
        status: statusFilter,
      });
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery]);

  async function handleAction(id: string, status: "APPROVED" | "REJECTED") {
    try {
      const res = await fetch(`/api/owner-submissions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setSubmissions((prev) =>
          prev.map((s) => (s.id === id ? { ...s, status } : s))
        );
        toast.success(
          status === "APPROVED"
            ? "Submission approved & published"
            : "Submission rejected"
        );
      } else {
        toast.error("Action failed", "Could not update submission status.");
      }
    } catch {
      toast.error("Network error", "Could not update submission status.");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-[#8A6D3B] font-semibold">
          Verification Queue
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141418]">
          Owner Property Submissions ({pagination.total})
        </h1>
        <p className="text-xs text-[#5D5850] mt-1">
          Approving an owner submission automatically publishes it as a verified listing on /properties.
        </p>
      </div>

      {/* Search & Status Filter */}
      <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#8A8377] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search owner name, phone, locality, city, or property type..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs sm:text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            const nextStatus = e.target.value;
            setStatusFilter(nextStatus);
            void fetchSubmissionsPage({
              page: 1,
              limit: pagination.limit,
              q: searchQuery,
              status: nextStatus,
            });
          }}
          className="px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs font-medium"
        >
          <option value="ALL">All Statuses</option>
          <option value="PENDING_REVIEW">Pending Review</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      {submissions.length === 0 ? (
        <div className="bg-white border border-[#E6DFD3] rounded-2xl p-8 text-sm text-[#5D5850]">
          No owner property submissions yet. Owners can submit listings via /post-property.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {submissions.map((s) => (
            <div
              key={s.id}
              className="bg-white border border-[#E6DFD3] rounded-2xl p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold uppercase text-[#8A6D3B]">
                    {s.transactionType} · {s.propertyType}
                  </span>
                  <h2 className="font-display text-2xl font-semibold text-[#141418]">
                    {s.bhk ? `${s.bhk} ` : ""}{s.locality}, {s.city}
                  </h2>
                  <p className="text-xs text-[#5D5850]">
                    Owner: {s.ownerName} ({s.ownerPhone})
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                    s.status === "APPROVED"
                      ? "bg-emerald-100 text-emerald-900"
                      : s.status === "REJECTED"
                      ? "bg-rose-100 text-rose-900"
                      : "bg-amber-100 text-amber-900"
                  }`}
                >
                  {s.status}
                </span>
              </div>

              <div className="text-xs text-[#2A292E] space-y-1">
                <p>
                  <strong>Expected:</strong> {s.expectedPriceDisplay} · <strong>Area:</strong> {s.areaSqft} sq.ft
                </p>
                {s.documentsNote && (
                  <p><strong>Documents:</strong> {s.documentsNote}</p>
                )}
                {s.description && <p className="text-[#5D5850]">{s.description}</p>}
              </div>

              {s.status === "PENDING_REVIEW" && (
                <div className="flex gap-2 pt-2 border-t border-[#EFE9DF]">
                  <button
                    type="button"
                    onClick={() => handleAction(s.id, "APPROVED")}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-full bg-emerald-800 text-white text-xs font-semibold"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(s.id, "REJECTED")}
                    className="px-4 py-2 rounded-full border border-rose-200 text-rose-800 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <PaginationControls
        pagination={pagination}
        loading={loadingPage}
        itemLabel="submissions"
        onPageChange={(nextPage) =>
          void fetchSubmissionsPage({
            page: nextPage,
            limit: pagination.limit,
            q: searchQuery,
            status: statusFilter,
          })
        }
        onLimitChange={(nextLimit) =>
          void fetchSubmissionsPage({
            page: 1,
            limit: nextLimit,
            q: searchQuery,
            status: statusFilter,
          })
        }
      />
    </div>
  );
}
