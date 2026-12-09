"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Plus, CalendarClock, Phone, Search } from "lucide-react";
import { useToast } from "./ToastProvider";
import { PaginationControls } from "./PaginationControls";
import type { PaginationMeta } from "@/lib/pagination";

interface VisitRow {
  id: string;
  projectName: string;
  customerName: string;
  customerPhone: string;
  scheduledAt: string;
  status: string;
  feedback: string | null;
  nextStep: string | null;
  assignedToId?: string | null;
  assignedTo: { id: string; name: string } | null;
}

export function AdminVisitsClient({
  initialVisits,
  initialPagination,
  projects,
  salesUsers,
  canAssign,
  currentUserId,
}: {
  initialVisits: VisitRow[];
  initialPagination: PaginationMeta;
  projects: { id: string; title: string }[];
  salesUsers: { id: string; name: string }[];
  canAssign: boolean;
  currentUserId: string;
}) {
  const toast = useToast();
  const [visits, setVisits] = useState(initialVisits);
  const [pagination, setPagination] = useState<PaginationMeta>(initialPagination);
  const [loadingPage, setLoadingPage] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const requestIdRef = useRef(0);
  const hasMountedRef = useRef(false);

  const [projectId, setProjectId] = useState(projects[0]?.id || "");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [assignedToId, setAssignedToId] = useState(
    canAssign ? salesUsers[0]?.id || "" : currentUserId
  );
  const [submitting, setSubmitting] = useState(false);

  const fetchVisitsPage = useCallback(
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

        const res = await fetch(`/api/visits?${params.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (reqId !== requestIdRef.current) return;
        setVisits(data.visits || []);
        if (data.pagination) setPagination(data.pagination);
      } catch {
        toast.error("Network error", "Could not load site visits.");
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
      void fetchVisitsPage({
        page: 1,
        limit: pagination.limit,
        q: searchQuery,
        status: statusFilter,
      });
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery]);

  async function handleCreateVisit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const proj = projects.find((p) => p.id === projectId);
      const res = await fetch("/api/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          projectName: proj?.title || "Site Visit",
          customerName,
          customerPhone,
          scheduledAt,
          assignedToId: canAssign ? assignedToId : currentUserId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Could not schedule visit", data.error || "Please verify the inputs.");
        return;
      }
      setCustomerName("");
      setCustomerPhone("");
      setScheduledAt("");
      toast.success(`Scheduled site visit for ${customerName}`);
      void fetchVisitsPage({
        page: 1,
        limit: pagination.limit,
        q: searchQuery,
        status: statusFilter,
      });
    } catch {
      toast.error("Network error", "Could not schedule site visit.");
    } finally {
      setSubmitting(false);
    }
  }

  async function updateVisit(
    id: string,
    payload: Record<string, unknown>,
    successMsg?: string
  ) {
    try {
      const res = await fetch(`/api/visits/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Update failed", data.error || "Unable to update site visit.");
        return;
      }
      setVisits((prev) =>
        prev.map((v) =>
          v.id === id
            ? {
                ...v,
                ...data.visit,
                scheduledAt: data.visit?.scheduledAt || v.scheduledAt,
              }
            : v
        )
      );
      if (successMsg) {
        toast.success(successMsg);
      }
    } catch {
      toast.error("Network error", "Unable to update site visit.");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-[#8A6D3B] font-semibold">
          {canAssign ? "Field Operations" : "My Assigned Site Visits"}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141418]">
          Site Visit Scheduling ({pagination.total})
        </h1>
      </div>

      {/* Quick Schedule Form */}
      <form
        onSubmit={handleCreateVisit}
        className="bg-white border border-[#E6DFD3] rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
      >
        <div className="lg:col-span-2">
          <label className="block text-[11px] font-medium mb-1">Project</label>
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-medium mb-1">Client Name *</label>
          <input
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium mb-1">Client Phone *</label>
          <input
            required
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium mb-1">Date &amp; Time *</label>
          <input
            required
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs"
          />
        </div>
        <div className="flex gap-2">
          {canAssign && (
            <select
              value={assignedToId}
              onChange={(e) => setAssignedToId(e.target.value)}
              aria-label="Assign Salesperson"
              className="w-full px-2.5 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs"
            >
              {salesUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#121216] text-white text-xs font-semibold shrink-0 disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5 text-[#C8A46B]" />
            {submitting ? "Saving..." : "Schedule"}
          </button>
        </div>
      </form>

      {/* Search & Status Filter */}
      <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#8A8377] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search client name, phone, project, or assignee..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs sm:text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            const nextStatus = e.target.value;
            setStatusFilter(nextStatus);
            void fetchVisitsPage({
              page: 1,
              limit: pagination.limit,
              q: searchQuery,
              status: nextStatus,
            });
          }}
          className="px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs font-medium"
        >
          <option value="ALL">All Statuses</option>
          <option value="SCHEDULED">Scheduled</option>
          <option value="COMPLETED">Completed</option>
          <option value="RESCHEDULED">Rescheduled</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {/* Visits Cards */}
      {visits.length === 0 ? (
        <div className="bg-white border border-[#E6DFD3] rounded-2xl p-8 text-center text-sm text-[#5D5850]">
          No site visits assigned to you yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visits.map((v) => (
            <div
              key={v.id}
              className="bg-white border border-[#E6DFD3] rounded-2xl p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#141418]">
                    {v.projectName}
                  </h2>
                  <p className="text-xs text-[#5D5850]">
                    {v.customerName} ·{" "}
                    <a
                      href={`tel:${v.customerPhone}`}
                      className="inline-flex items-center gap-1 text-[#8A6D3B] font-semibold hover:underline"
                    >
                      <Phone className="w-3 h-3" /> {v.customerPhone}
                    </a>
                  </p>
                </div>
                <select
                  value={v.status}
                  onChange={(e) =>
                    updateVisit(
                      v.id,
                      { status: e.target.value },
                      `Visit marked ${e.target.value.toLowerCase()}`
                    )
                  }
                  className="px-2.5 py-1 rounded-full border border-[#E6DFD3] bg-[#FAF8F5] text-xs font-semibold"
                >
                  <option value="SCHEDULED">Scheduled</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="RESCHEDULED">Rescheduled</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8A6D3B] font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarClock className="w-4 h-4" />
                  {new Date(v.scheduledAt).toLocaleString("en-IN")}
                </span>
                {canAssign ? (
                  <select
                    value={v.assignedTo?.id || v.assignedToId || ""}
                    onChange={(e) =>
                      updateVisit(
                        v.id,
                        { assignedToId: e.target.value || null },
                        "Updated visit assignee"
                      )
                    }
                    className="px-2.5 py-1 rounded-lg border border-[#E2DAD0] bg-[#FAF8F5] text-[11px] text-[#141418]"
                  >
                    <option value="">Unassigned</option>
                    {salesUsers.map((u) => (
                      <option key={u.id} value={u.id}>
                        Assigned: {u.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  v.assignedTo && (
                    <span className="text-[#5D5850]">Assigned: {v.assignedTo.name}</span>
                  )
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#EFE9DF]">
                <input
                  defaultValue={v.feedback || ""}
                  onBlur={(e) => {
                    if (e.target.value !== (v.feedback || "")) {
                      void updateVisit(v.id, { feedback: e.target.value }, "Saved visit feedback");
                    }
                  }}
                  placeholder="Visit feedback (saves on blur)"
                  className="px-3 py-1.5 rounded-lg border border-[#E2DAD0] bg-[#FAF8F5] text-xs"
                />
                <input
                  defaultValue={v.nextStep || ""}
                  onBlur={(e) => {
                    if (e.target.value !== (v.nextStep || "")) {
                      void updateVisit(v.id, { nextStep: e.target.value }, "Saved next step");
                    }
                  }}
                  placeholder="Next step (saves on blur)"
                  className="px-3 py-1.5 rounded-lg border border-[#E2DAD0] bg-[#FAF8F5] text-xs"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      <PaginationControls
        pagination={pagination}
        loading={loadingPage}
        itemLabel="visits"
        onPageChange={(nextPage) =>
          void fetchVisitsPage({
            page: nextPage,
            limit: pagination.limit,
            q: searchQuery,
            status: statusFilter,
          })
        }
        onLimitChange={(nextLimit) =>
          void fetchVisitsPage({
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
