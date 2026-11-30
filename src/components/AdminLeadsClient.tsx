"use client";

import React, { useMemo, useState } from "react";
import {
  Download,
  AlertTriangle,
  MessageCircle,
  Phone,
  X,
  Plus,
} from "lucide-react";
import { LEAD_STAGES, buildWhatsAppUrl } from "@/lib/constants";

interface ActivityRow {
  id: string;
  activityType: string;
  outcome: string | null;
  notes: string;
  nextAction: string | null;
  createdAt: string;
}

interface LeadRow {
  id: string;
  leadCode: string;
  name: string;
  phone: string;
  email: string | null;
  city: string | null;
  preferredLocality: string | null;
  budget: string | null;
  bhk: string | null;
  interestedProjectName: string | null;
  buyingTimeline: string | null;
  message: string | null;
  source: string;
  sourcePage: string | null;
  status: string;
  assignedToId: string | null;
  assignedTo: { id: string; name: string } | null;
  nextFollowUp: string | null;
  notes: string | null;
  isDuplicateFlagged: boolean;
  createdAt: string;
  activities: ActivityRow[];
}

interface SalesUser {
  id: string;
  name: string;
  role: string;
}

export function AdminLeadsClient({
  initialLeads,
  salesUsers,
}: {
  initialLeads: LeadRow[];
  salesUsers: SalesUser[];
}) {
  const [leads, setLeads] = useState(initialLeads);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [cityFilter, setCityFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);

  // Activity form state
  const [activityType, setActivityType] = useState("CALL");
  const [activityOutcome, setActivityOutcome] = useState("Connected");
  const [activityNote, setActivityNote] = useState("");
  const [nextFollowUp, setNextFollowUp] = useState("");
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    return leads.filter((l) => {
      if (statusFilter !== "ALL" && l.status !== statusFilter) return false;
      if (cityFilter !== "ALL" && l.city !== cityFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${l.name} ${l.phone} ${l.leadCode} ${l.interestedProjectName || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [leads, statusFilter, cityFilter, search]);

  const activeLead = leads.find((l) => l.id === selectedLeadId) || null;

  async function updateLead(id: string, payload: Record<string, unknown>) {
    setSaving(true);
    try {
      const res = await fetch(`/api/leads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        setLeads((prev) =>
          prev.map((l) =>
            l.id === id
              ? {
                  ...l,
                  ...data.lead,
                  createdAt: l.createdAt,
                  activities: data.lead.activities || l.activities,
                }
              : l
          )
        );
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleAddActivity(e: React.FormEvent) {
    e.preventDefault();
    if (!activeLead || !activityNote.trim()) return;
    await updateLead(activeLead.id, {
      activityType,
      outcome: activityOutcome,
      activityNote,
      nextFollowUp: nextFollowUp || undefined,
    });
    setActivityNote("");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#8A6D3B] font-semibold">
            Sales Pipeline
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141418]">
            Lead Management CRM ({filtered.length})
          </h1>
        </div>

        <button
          type="button"
          onClick={() => window.location.assign("/api/leads?format=csv")}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#121216] text-[#FAF8F5] text-xs font-semibold hover:bg-[#26262E]"
        >
          <Download className="w-4 h-4 text-[#C8A46B]" />
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4 flex flex-wrap gap-3 items-center">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, phone, lead ID, project..."
          className="px-3.5 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs sm:text-sm flex-1 min-w-[200px]"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs font-medium"
        >
          <option value="ALL">All Pipeline Stages</option>
          {LEAD_STAGES.map((s) => (
            <option key={s.key} value={s.key}>{s.label}</option>
          ))}
        </select>
        <select
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs font-medium"
        >
          <option value="ALL">All Zones</option>
          <option value="Bengaluru">Bengaluru</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#E6DFD3] rounded-2xl overflow-x-auto shadow-sm">
        <table className="w-full text-left text-xs sm:text-sm min-w-[900px]">
          <thead className="bg-[#FAF8F5] border-b border-[#E6DFD3] text-[11px] uppercase tracking-wider text-[#6E685F]">
            <tr>
              <th className="p-4">Lead</th>
              <th className="p-4">Interest &amp; Budget</th>
              <th className="p-4">Source</th>
              <th className="p-4">Stage</th>
              <th className="p-4">Assigned To</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE9DF]">
            {filtered.map((lead) => {
              const stage = LEAD_STAGES.find((s) => s.key === lead.status);
              return (
                <tr key={lead.id} className="hover:bg-[#FAF8F5]/60">
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#141418]">{lead.name}</span>
                      {lead.isDuplicateFlagged && (
                        <span
                          title="Duplicate phone/email detected"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-semibold"
                        >
                          <AlertTriangle className="w-3 h-3" /> Dup
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#5D5850]">
                      {lead.phone} · <span className="font-mono">{lead.leadCode}</span>
                    </p>
                  </td>
                  <td className="p-4 text-xs">
                    <p className="font-medium text-[#141418]">
                      {lead.interestedProjectName || lead.city || "General Advisory"}
                    </p>
                    <p className="text-[#6E685F]">
                      {[lead.bhk, lead.budget, lead.buyingTimeline].filter(Boolean).join(" · ")}
                    </p>
                  </td>
                  <td className="p-4 text-xs text-[#5D5850]">
                    <span className="font-medium block">{lead.source}</span>
                    <span className="text-[11px]">
                      {new Date(lead.createdAt).toLocaleDateString("en-IN")}
                    </span>
                  </td>
                  <td className="p-4">
                    <select
                      value={lead.status}
                      onChange={(e) => updateLead(lead.id, { status: e.target.value })}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                        stage?.color || "bg-stone-100"
                      }`}
                    >
                      {LEAD_STAGES.map((s) => (
                        <option key={s.key} value={s.key}>{s.label}</option>
                      ))}
                    </select>
                  </td>
                  <td className="p-4">
                    <select
                      value={lead.assignedToId || ""}
                      onChange={(e) =>
                        updateLead(lead.id, { assignedToId: e.target.value || null })
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-[#E2DAD0] bg-[#FAF8F5] text-xs"
                    >
                      <option value="">Unassigned</option>
                      {salesUsers.map((u) => (
                        <option key={u.id} value={u.id}>{u.name}</option>
                      ))}
                    </select>
                  </td>
                  <td className="p-4 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedLeadId(lead.id)}
                      className="px-3 py-1.5 rounded-full bg-[#121216] text-white text-xs font-semibold hover:bg-[#26262E]"
                    >
                      Notes &amp; Follow-Up
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Lead Detail & Activity Drawer */}
      {activeLead && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex justify-end">
          <div className="bg-white w-full max-w-lg h-full overflow-y-auto p-6 space-y-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#EFE9DF] pb-4">
              <div>
                <p className="text-xs font-mono text-[#8A6D3B]">{activeLead.leadCode}</p>
                <h2 className="font-display text-2xl font-semibold text-[#141418]">
                  {activeLead.name}
                </h2>
                <p className="text-xs text-[#5D5850]">
                  {activeLead.phone} {activeLead.email ? `· ${activeLead.email}` : ""}
                </p>
              </div>
              <button type="button" onClick={() => setSelectedLeadId(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex gap-2">
              <a
                href={`tel:${activeLead.phone}`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-full border border-[#E6DFD3] text-xs font-semibold"
              >
                <Phone className="w-3.5 h-3.5 text-[#C8A46B]" /> Call Client
              </a>
              <a
                href={buildWhatsAppUrl(
                  `Hello ${activeLead.name}, this is Moksha Realty regarding ${
                    activeLead.interestedProjectName || "your property enquiry"
                  }.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-full bg-emerald-800 text-white text-xs font-semibold"
              >
                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
              </a>
            </div>

            {activeLead.message && (
              <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E6DFD3] text-xs">
                <span className="font-semibold block text-[#8A6D3B] mb-1">Client Message</span>
                {activeLead.message}
              </div>
            )}

            {/* Add Activity / Follow-Up */}
            <form onSubmit={handleAddActivity} className="space-y-3 border-t border-[#EFE9DF] pt-4">
              <h3 className="text-xs uppercase tracking-wider font-semibold text-[#141418]">
                Log Call / Follow-Up Note
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={activityType}
                  onChange={(e) => setActivityType(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs"
                >
                  <option value="CALL">Phone Call</option>
                  <option value="WHATSAPP">WhatsApp</option>
                  <option value="EMAIL">Email</option>
                  <option value="NOTE">Internal Note</option>
                </select>
                <input
                  value={activityOutcome}
                  onChange={(e) => setActivityOutcome(e.target.value)}
                  placeholder="Outcome (e.g. Interested)"
                  className="px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs"
                />
              </div>
              <textarea
                required
                rows={2}
                value={activityNote}
                onChange={(e) => setActivityNote(e.target.value)}
                placeholder="Conversation summary and next steps..."
                className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs"
              />
              <div>
                <label className="block text-[11px] text-[#6E685F] mb-1">
                  Next Follow-Up Date (Optional)
                </label>
                <input
                  type="datetime-local"
                  value={nextFollowUp}
                  onChange={(e) => setNextFollowUp(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-[#121216] text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5 text-[#C8A46B]" />
                {saving ? "Saving..." : "Log Interaction"}
              </button>
            </form>

            {/* Activity Timeline */}
            <div className="space-y-3 border-t border-[#EFE9DF] pt-4">
              <h3 className="text-xs uppercase tracking-wider font-semibold text-[#141418]">
                Activity Timeline
              </h3>
              {activeLead.activities.map((act) => (
                <div
                  key={act.id}
                  className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E6DFD3] text-xs space-y-1"
                >
                  <div className="flex justify-between font-semibold">
                    <span className="text-[#8A6D3B]">
                      {act.activityType} {act.outcome ? `· ${act.outcome}` : ""}
                    </span>
                    <span className="text-[#8A8377]">
                      {new Date(act.createdAt).toLocaleString("en-IN")}
                    </span>
                  </div>
                  <p className="text-[#2A292E]">{act.notes}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
