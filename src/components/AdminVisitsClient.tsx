"use client";

import React, { useState } from "react";
import { Plus, CalendarClock } from "lucide-react";

interface VisitRow {
  id: string;
  projectName: string;
  customerName: string;
  customerPhone: string;
  scheduledAt: string;
  status: string;
  feedback: string | null;
  nextStep: string | null;
  assignedTo: { id: string; name: string } | null;
}

export function AdminVisitsClient({
  initialVisits,
  projects,
  salesUsers,
}: {
  initialVisits: VisitRow[];
  projects: { id: string; title: string }[];
  salesUsers: { id: string; name: string }[];
}) {
  const [visits, setVisits] = useState(initialVisits);
  const [projectId, setProjectId] = useState(projects[0]?.id || "");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [assignedToId, setAssignedToId] = useState(salesUsers[0]?.id || "");

  async function handleCreateVisit(e: React.FormEvent) {
    e.preventDefault();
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
        assignedToId,
      }),
    });
    if (res.ok) {
      window.location.reload();
    }
  }

  async function updateVisit(id: string, payload: Record<string, unknown>) {
    const res = await fetch(`/api/visits/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setVisits((prev) => prev.map((v) => (v.id === id ? { ...v, ...payload } : v)));
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-[#8A6D3B] font-semibold">
          Field Operations
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141418]">
          Site Visit Scheduling ({visits.length})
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
              <option key={p.id} value={p.id}>{p.title}</option>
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
          <select
            value={assignedToId}
            onChange={(e) => setAssignedToId(e.target.value)}
            aria-label="Assign Salesperson"
            className="w-full px-2.5 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs"
          >
            {salesUsers.map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#121216] text-white text-xs font-semibold shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-[#C8A46B]" />
            Schedule
          </button>
        </div>
      </form>

      {/* Visits Cards */}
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
                  {v.customerName} · {v.customerPhone}
                </p>
              </div>
              <select
                value={v.status}
                onChange={(e) => updateVisit(v.id, { status: e.target.value })}
                className="px-2.5 py-1 rounded-full border border-[#E6DFD3] bg-[#FAF8F5] text-xs font-semibold"
              >
                <option value="SCHEDULED">Scheduled</option>
                <option value="COMPLETED">Completed</option>
                <option value="RESCHEDULED">Rescheduled</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#8A6D3B] font-medium">
              <CalendarClock className="w-4 h-4" />
              {new Date(v.scheduledAt).toLocaleString("en-IN")}
              {v.assignedTo ? ` · Assigned: ${v.assignedTo.name}` : ""}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#EFE9DF]">
              <input
                defaultValue={v.feedback || ""}
                onBlur={(e) => updateVisit(v.id, { feedback: e.target.value })}
                placeholder="Visit feedback (saves on blur)"
                className="px-3 py-1.5 rounded-lg border border-[#E2DAD0] bg-[#FAF8F5] text-xs"
              />
              <input
                defaultValue={v.nextStep || ""}
                onBlur={(e) => updateVisit(v.id, { nextStep: e.target.value })}
                placeholder="Next step (saves on blur)"
                className="px-3 py-1.5 rounded-lg border border-[#E2DAD0] bg-[#FAF8F5] text-xs"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
