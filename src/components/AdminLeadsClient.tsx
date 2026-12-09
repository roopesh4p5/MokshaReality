"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Download,
  AlertTriangle,
  MessageCircle,
  Phone,
  PhoneCall,
  X,
  Plus,
  Flame,
  MapPin,
  CalendarClock,
  UserPlus,
} from "lucide-react";
import {
  CALL_OUTCOMES,
  CLIENT_INTEREST_LEVELS,
  LEAD_SOURCES,
  LEAD_STAGES,
  LEAD_TEMPERATURES,
  buildWhatsAppUrl,
} from "@/lib/constants";
import { formatRoleLabel } from "@/lib/roles";
import { useToast } from "./ToastProvider";
import { PaginationControls } from "./PaginationControls";
import type { PaginationMeta } from "@/lib/pagination";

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
  interestedProjectId: string | null;
  interestedProjectName: string | null;
  buyingTimeline: string | null;
  message: string | null;
  source: string;
  sourcePage: string | null;
  status: string;
  leadTemperature: string;
  clientInterest: string;
  assignedToId: string | null;
  assignedTo: { id: string; name: string; role?: string } | null;
  addedBy?: { id: string; name: string; role?: string } | null;
  nextFollowUp: string | null;
  lastInteraction?: string | null;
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

interface ProjectOption {
  id: string;
  title: string;
  localityName: string;
}

interface LeadPermissions {
  canAssign: boolean;
  canCreateLead: boolean;
  canScheduleVisit: boolean;
  isSalesExec: boolean;
  currentUserId: string;
}

function getTempMeta(temp: string) {
  return (
    LEAD_TEMPERATURES.find((t) => t.key === temp) ||
    LEAD_TEMPERATURES[1]
  );
}

function getInterestLabel(key: string) {
  return (
    CLIENT_INTEREST_LEVELS.find((i) => i.key === key)?.label ||
    key.replace(/_/g, " ")
  );
}

function toDatetimeLocalValue(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

interface LeadCounts {
  all: number;
  hot: number;
  warm: number;
  cold: number;
  due: number;
  unassigned: number;
}

export function AdminLeadsClient({
  initialLeads,
  initialPagination,
  initialCounts,
  salesUsers,
  projects,
  localities,
  permissions,
}: {
  initialLeads: LeadRow[];
  initialPagination: PaginationMeta;
  initialCounts: LeadCounts;
  salesUsers: SalesUser[];
  projects: ProjectOption[];
  localities: string[];
  permissions: LeadPermissions;
}) {
  const toast = useToast();
  const [leads, setLeads] = useState(initialLeads);
  const [pagination, setPagination] = useState<PaginationMeta>(initialPagination);
  const [counts, setCounts] = useState<LeadCounts>(initialCounts);
  const [loadingPage, setLoadingPage] = useState(false);

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [tempFilter, setTempFilter] = useState("ALL");
  const [localityFilter, setLocalityFilter] = useState("ALL");
  const [assigneeFilter, setAssigneeFilter] = useState("ALL");
  const [onlyFollowUpsDue, setOnlyFollowUpsDue] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [nowMs] = useState<number>(() => Date.now());
  const requestIdRef = useRef(0);
  const hasMountedRef = useRef(false);

  // Add Lead Modal state (Marketing / Admin / Super Admin)
  const [showAddLeadModal, setShowAddLeadModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newCity, setNewCity] = useState("Bengaluru");
  const [newLocality, setNewLocality] = useState("");
  const [newProjectId, setNewProjectId] = useState("");
  const [newBhk, setNewBhk] = useState("");
  const [newBudget, setNewBudget] = useState("");
  const [newTimeline, setNewTimeline] = useState("");
  const [newSource, setNewSource] = useState("DIGITAL_MARKETING");
  const [newTemperature, setNewTemperature] = useState("WARM");
  const [newInterest, setNewInterest] = useState("HIGH");
  const [newAssignedToId, setNewAssignedToId] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [creatingLead, setCreatingLead] = useState(false);

  // Drawer Activity / Call Log state
  const [activityType, setActivityType] = useState("CALL");
  const [activityOutcome, setActivityOutcome] = useState<string>(CALL_OUTCOMES[0]);
  const [activityNote, setActivityNote] = useState("");
  const [nextFollowUp, setNextFollowUp] = useState("");
  const [drawerTemp, setDrawerTemp] = useState("WARM");
  const [drawerInterest, setDrawerInterest] = useState("MEDIUM");
  const [drawerLocality, setDrawerLocality] = useState("");
  const [saving, setSaving] = useState(false);

  // Inline Site Visit Scheduler inside Drawer
  const [showVisitForm, setShowVisitForm] = useState(false);
  const [visitProjectId, setVisitProjectId] = useState(projects[0]?.id || "");
  const [visitScheduledAt, setVisitScheduledAt] = useState("");
  const [visitNextStep, setVisitNextStep] = useState("Confirm pickup/location pin on WhatsApp");
  const [schedulingVisit, setSchedulingVisit] = useState(false);

  const locationOptions = useMemo(() => {
    const set = new Set<string>(localities);
    for (const l of leads) {
      if (l.preferredLocality) set.add(l.preferredLocality);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [localities, leads]);

  const fetchLeadsPage = useCallback(
    async (opts: {
      page: number;
      limit: number;
      q: string;
      status: string;
      temperature: string;
      locality: string;
      assignedToId: string;
      dueOnly: boolean;
    }) => {
      const reqId = ++requestIdRef.current;
      setLoadingPage(true);
      try {
        const params = new URLSearchParams({
          page: String(opts.page),
          limit: String(opts.limit),
          includeCounts: "1",
        });
        if (opts.q.trim()) params.set("q", opts.q.trim());
        if (opts.status !== "ALL") params.set("status", opts.status);
        if (opts.temperature !== "ALL") params.set("temperature", opts.temperature);
        if (opts.locality !== "ALL") params.set("locality", opts.locality);
        if (opts.assignedToId !== "ALL") params.set("assignedToId", opts.assignedToId);
        if (opts.dueOnly) params.set("dueOnly", "1");

        const res = await fetch(`/api/leads?${params.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (reqId !== requestIdRef.current) return;
        setLeads(data.leads || []);
        if (data.pagination) setPagination(data.pagination);
        if (data.counts) setCounts(data.counts);
      } catch {
        toast.error("Network error", "Could not load leads.");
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
      void fetchLeadsPage({
        page: 1,
        limit: pagination.limit,
        q: search,
        status: statusFilter,
        temperature: tempFilter,
        locality: localityFilter,
        assignedToId: assigneeFilter,
        dueOnly: onlyFollowUpsDue,
      });
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const exportCsvUrl = useMemo(() => {
    const params = new URLSearchParams({ format: "csv" });
    if (search.trim()) params.set("q", search.trim());
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    if (tempFilter !== "ALL") params.set("temperature", tempFilter);
    if (localityFilter !== "ALL") params.set("locality", localityFilter);
    if (assigneeFilter !== "ALL") params.set("assignedToId", assigneeFilter);
    if (onlyFollowUpsDue) params.set("dueOnly", "1");
    return `/api/leads?${params.toString()}`;
  }, [search, statusFilter, tempFilter, localityFilter, assigneeFilter, onlyFollowUpsDue]);

  const filtered = leads;

  const activeLead = leads.find((l) => l.id === selectedLeadId) || null;

  function openDrawer(lead: LeadRow, initialType: "CALL" | "NOTE" = "CALL") {
    setSelectedLeadId(lead.id);
    setActivityType(initialType);
    setActivityOutcome(initialType === "CALL" ? CALL_OUTCOMES[0] : "Follow-Up Note");
    setActivityNote("");
    setNextFollowUp(toDatetimeLocalValue(lead.nextFollowUp));
    setDrawerTemp(lead.leadTemperature || "WARM");
    setDrawerInterest(lead.clientInterest || "MEDIUM");
    setDrawerLocality(lead.preferredLocality || "");
    setShowVisitForm(false);
    setVisitProjectId(lead.interestedProjectId || projects[0]?.id || "");
    setVisitScheduledAt("");
  }

  async function updateLead(
    id: string,
    payload: Record<string, unknown>,
    successTitle?: string
  ) {
    setSaving(true);
    try {
      const res = await fetch(`/api/leads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Update failed", data.error || "Could not update lead.");
        return false;
      }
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
      if (successTitle) {
        toast.success(successTitle);
      }
      return true;
    } catch {
      toast.error("Network error", "Could not update lead.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleAddActivity(e: React.FormEvent) {
    e.preventDefault();
    if (!activeLead) return;
    if (activityType !== "CALL" && !activityNote.trim()) return;

    const ok = await updateLead(activeLead.id, {
      activityType,
      outcome: activityOutcome,
      activityNote:
        activityNote.trim() ||
        `${activityType === "CALL" ? "Call logged" : "Follow-up"}: ${activityOutcome}`,
      nextFollowUp: nextFollowUp || null,
      leadTemperature: drawerTemp,
      clientInterest: drawerInterest,
      preferredLocality: drawerLocality || null,
    });
    if (ok) {
      setActivityNote("");
      toast.success(`Logged ${activityType.toLowerCase()} for ${activeLead.name}`);
    }
  }

  async function handleCreateClientLead(e: React.FormEvent) {
    e.preventDefault();
    setCreatingLead(true);
    try {
      const selectedProj = projects.find((p) => p.id === newProjectId);
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceMode: "CRM",
          name: newName,
          phone: newPhone,
          email: newEmail || null,
          city: newCity || "Bengaluru",
          preferredLocality: newLocality || selectedProj?.localityName || null,
          interestedProjectId: newProjectId || null,
          interestedProjectName: selectedProj?.title || null,
          bhk: newBhk || null,
          budget: newBudget || null,
          buyingTimeline: newTimeline || null,
          source: newSource,
          leadTemperature: newTemperature,
          clientInterest: newInterest,
          assignedToId: permissions.canAssign ? newAssignedToId || null : null,
          notes: newNotes || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Could not add lead", data.error || "Could not create client lead.");
        return;
      }
      setShowAddLeadModal(false);
      setNewName("");
      setNewPhone("");
      setNewEmail("");
      setNewLocality("");
      setNewProjectId("");
      setNewBhk("");
      setNewBudget("");
      setNewTimeline("");
      setNewAssignedToId("");
      setNewNotes("");
      toast.success(
        `Added client lead ${data.lead?.name || newName}`,
        `Lead Ref: ${data.leadCode}`
      );
      void fetchLeadsPage({
        page: 1,
        limit: pagination.limit,
        q: search,
        status: statusFilter,
        temperature: tempFilter,
        locality: localityFilter,
        assignedToId: assigneeFilter,
        dueOnly: onlyFollowUpsDue,
      });
    } catch {
      toast.error("Network error", "Could not create client lead.");
    } finally {
      setCreatingLead(false);
    }
  }

  async function handleScheduleVisitFromLead(e: React.FormEvent) {
    e.preventDefault();
    if (!activeLead || !visitScheduledAt) return;
    setSchedulingVisit(true);
    try {
      const proj = projects.find((p) => p.id === visitProjectId);
      const res = await fetch("/api/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId: activeLead.id,
          projectId: visitProjectId || null,
          projectName: proj?.title || activeLead.interestedProjectName || "Site Visit",
          customerName: activeLead.name,
          customerPhone: activeLead.phone,
          scheduledAt: visitScheduledAt,
          assignedToId: activeLead.assignedToId || permissions.currentUserId,
          nextStep: visitNextStep,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Could not schedule visit", data.error || "Unable to schedule site visit.");
        return;
      }
      setShowVisitForm(false);
      setVisitScheduledAt("");
      await updateLead(activeLead.id, { status: "SITE_VISIT_SCHEDULED" });
      toast.success(`Site visit scheduled for ${activeLead.name}`);
    } finally {
      setSchedulingVisit(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#8A6D3B] font-semibold">
            {permissions.isSalesExec
              ? "My Assigned Leads & Calling Queue"
              : permissions.canAssign
                ? "Sales Pipeline & Assignment"
                : "Digital Marketing Lead Capture"}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141418]">
            Lead Management CRM ({pagination.total})
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {permissions.canCreateLead && (
            <button
              type="button"
              onClick={() => setShowAddLeadModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#C8A46B] text-[#121216] text-xs font-semibold hover:bg-[#d8b47b] whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              Add Lead
            </button>
          )}
          <a
            href={exportCsvUrl}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#121216] text-[#FAF8F5] text-xs font-semibold hover:bg-[#26262E]"
          >
            <Download className="w-4 h-4 text-[#C8A46B]" />
            Export CSV
          </a>
        </div>
      </div>

      {/* Quick Follow-Up & Priority Chips */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setTempFilter("ALL");
            setOnlyFollowUpsDue(false);
            setAssigneeFilter("ALL");
            void fetchLeadsPage({
              page: 1,
              limit: pagination.limit,
              q: search,
              status: statusFilter,
              temperature: "ALL",
              locality: localityFilter,
              assignedToId: "ALL",
              dueOnly: false,
            });
          }}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
            tempFilter === "ALL" && !onlyFollowUpsDue && assigneeFilter === "ALL"
              ? "bg-[#121216] text-white border-[#121216]"
              : "bg-white border-[#E6DFD3] text-[#5D5850]"
          }`}
        >
          All ({counts.all})
        </button>
        <button
          type="button"
          onClick={() => {
            const nextTemp = tempFilter === "HOT" ? "ALL" : "HOT";
            setTempFilter(nextTemp);
            void fetchLeadsPage({
              page: 1,
              limit: pagination.limit,
              q: search,
              status: statusFilter,
              temperature: nextTemp,
              locality: localityFilter,
              assignedToId: assigneeFilter,
              dueOnly: onlyFollowUpsDue,
            });
          }}
          className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
            tempFilter === "HOT"
              ? "bg-rose-600 text-white border-rose-600"
              : "bg-rose-50 text-rose-900 border-rose-200"
          }`}
        >
          <Flame className="w-3.5 h-3.5" /> Hot ({counts.hot})
        </button>
        <button
          type="button"
          onClick={() => {
            const nextTemp = tempFilter === "WARM" ? "ALL" : "WARM";
            setTempFilter(nextTemp);
            void fetchLeadsPage({
              page: 1,
              limit: pagination.limit,
              q: search,
              status: statusFilter,
              temperature: nextTemp,
              locality: localityFilter,
              assignedToId: assigneeFilter,
              dueOnly: onlyFollowUpsDue,
            });
          }}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
            tempFilter === "WARM"
              ? "bg-amber-600 text-white border-amber-600"
              : "bg-amber-50 text-amber-900 border-amber-200"
          }`}
        >
          Warm ({counts.warm})
        </button>
        <button
          type="button"
          onClick={() => {
            const nextTemp = tempFilter === "COLD" ? "ALL" : "COLD";
            setTempFilter(nextTemp);
            void fetchLeadsPage({
              page: 1,
              limit: pagination.limit,
              q: search,
              status: statusFilter,
              temperature: nextTemp,
              locality: localityFilter,
              assignedToId: assigneeFilter,
              dueOnly: onlyFollowUpsDue,
            });
          }}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
            tempFilter === "COLD"
              ? "bg-sky-700 text-white border-sky-700"
              : "bg-sky-50 text-sky-900 border-sky-200"
          }`}
        >
          Cold ({counts.cold})
        </button>
        <button
          type="button"
          onClick={() => {
            const nextDue = !onlyFollowUpsDue;
            setOnlyFollowUpsDue(nextDue);
            void fetchLeadsPage({
              page: 1,
              limit: pagination.limit,
              q: search,
              status: statusFilter,
              temperature: tempFilter,
              locality: localityFilter,
              assignedToId: assigneeFilter,
              dueOnly: nextDue,
            });
          }}
          className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
            onlyFollowUpsDue
              ? "bg-[#8A6D3B] text-white border-[#8A6D3B]"
              : "bg-white text-[#8A6D3B] border-[#D8CFC0]"
          }`}
        >
          <CalendarClock className="w-3.5 h-3.5" /> Follow-Ups Due ({counts.due})
        </button>
        {permissions.canAssign && (
          <button
            type="button"
            onClick={() => {
              const nextAssignee = assigneeFilter === "UNASSIGNED" ? "ALL" : "UNASSIGNED";
              setAssigneeFilter(nextAssignee);
              void fetchLeadsPage({
                page: 1,
                limit: pagination.limit,
                q: search,
                status: statusFilter,
                temperature: tempFilter,
                locality: localityFilter,
                assignedToId: nextAssignee,
                dueOnly: onlyFollowUpsDue,
              });
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
              assigneeFilter === "UNASSIGNED"
                ? "bg-[#121216] text-[#E6C994] border-[#C8A46B]"
                : "bg-white text-[#5D5850] border-[#E6DFD3]"
            }`}
          >
            Unassigned ({counts.unassigned})
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4 flex flex-wrap gap-3 items-center">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, phone, lead ID, location, project..."
          className="px-3.5 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs sm:text-sm flex-1 min-w-[200px]"
        />
        <select
          value={statusFilter}
          onChange={(e) => {
            const nextStatus = e.target.value;
            setStatusFilter(nextStatus);
            void fetchLeadsPage({
              page: 1,
              limit: pagination.limit,
              q: search,
              status: nextStatus,
              temperature: tempFilter,
              locality: localityFilter,
              assignedToId: assigneeFilter,
              dueOnly: onlyFollowUpsDue,
            });
          }}
          className="px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs font-medium"
        >
          <option value="ALL">All Pipeline Stages</option>
          {LEAD_STAGES.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
        <select
          value={localityFilter}
          onChange={(e) => {
            const nextLoc = e.target.value;
            setLocalityFilter(nextLoc);
            void fetchLeadsPage({
              page: 1,
              limit: pagination.limit,
              q: search,
              status: statusFilter,
              temperature: tempFilter,
              locality: nextLoc,
              assignedToId: assigneeFilter,
              dueOnly: onlyFollowUpsDue,
            });
          }}
          className="px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs font-medium"
        >
          <option value="ALL">All Locations</option>
          {locationOptions.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>
        {!permissions.isSalesExec && (
          <select
            value={assigneeFilter}
            onChange={(e) => {
              const nextAssignee = e.target.value;
              setAssigneeFilter(nextAssignee);
              void fetchLeadsPage({
                page: 1,
                limit: pagination.limit,
                q: search,
                status: statusFilter,
                temperature: tempFilter,
                locality: localityFilter,
                assignedToId: nextAssignee,
                dueOnly: onlyFollowUpsDue,
              });
            }}
            className="px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs font-medium"
          >
            <option value="ALL">All Assignees</option>
            <option value="UNASSIGNED">Unassigned Only</option>
            {salesUsers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({formatRoleLabel(u.role)})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Table */}
      <div className="bg-white border border-[#E6DFD3] rounded-2xl overflow-x-auto shadow-sm">
        <table className="w-full text-left text-xs sm:text-sm min-w-[980px]">
          <thead className="bg-[#FAF8F5] border-b border-[#E6DFD3] text-[11px] uppercase tracking-wider text-[#6E685F]">
            <tr>
              <th className="p-4">Client &amp; Location</th>
              <th className="p-4">Interest &amp; Source</th>
              <th className="p-4">Follow-Up Status</th>
              <th className="p-4">Stage</th>
              <th className="p-4">Assigned To</th>
              <th className="p-4 text-right">Call &amp; Follow-Up</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE9DF]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-sm text-[#5D5850]">
                  {permissions.isSalesExec && leads.length === 0
                    ? "No leads have been assigned to you yet."
                    : "No leads match the selected filters."}
                </td>
              </tr>
            ) : (
              filtered.map((lead) => {
                const stage = LEAD_STAGES.find((s) => s.key === lead.status);
                const tempMeta = getTempMeta(lead.leadTemperature);
                const isOverdue =
                  lead.nextFollowUp &&
                  lead.status !== "CONVERTED" &&
                  lead.status !== "LOST_ON_HOLD" &&
                  new Date(lead.nextFollowUp).getTime() < nowMs;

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
                      {(lead.preferredLocality || lead.city) && (
                        <span className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F5F2EC] border border-[#E6DFD3] text-[11px] font-medium text-[#5D5850]">
                          <MapPin className="w-3 h-3 text-[#8A6D3B]" />
                          {[lead.preferredLocality, lead.city].filter(Boolean).join(", ")}
                        </span>
                      )}
                    </td>

                    <td className="p-4 text-xs">
                      <p className="font-medium text-[#141418]">
                        {lead.interestedProjectName || lead.city || "General Advisory"}
                      </p>
                      <p className="text-[#6E685F]">
                        {[lead.bhk, lead.budget, lead.buyingTimeline].filter(Boolean).join(" · ") ||
                          "Requirement pending"}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[10px] font-semibold">
                          {getInterestLabel(lead.clientInterest)}
                        </span>
                        <span className="text-[11px] text-[#8A8377]">
                          {lead.source.replace(/_/g, " ")}
                          {lead.addedBy ? ` · by ${lead.addedBy.name}` : ""}
                        </span>
                      </div>
                    </td>

                    <td className="p-4 text-xs space-y-1.5">
                      <select
                        value={lead.leadTemperature || "WARM"}
                        onChange={(e) =>
                          updateLead(
                            lead.id,
                            { leadTemperature: e.target.value },
                            `Priority set to ${e.target.value}`
                          )
                        }
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${tempMeta.color}`}
                      >
                        {LEAD_TEMPERATURES.map((t) => (
                          <option key={t.key} value={t.key}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                      {lead.nextFollowUp && (
                        <p
                          className={`text-[11px] font-medium ${
                            isOverdue ? "text-rose-700 font-semibold" : "text-[#5D5850]"
                          }`}
                        >
                          {isOverdue ? "Overdue: " : "Next: "}
                          {new Date(lead.nextFollowUp).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                          })}
                        </p>
                      )}
                    </td>

                    <td className="p-4">
                      <select
                        value={lead.status}
                        onChange={(e) =>
                          updateLead(
                            lead.id,
                            { status: e.target.value },
                            `Stage updated for ${lead.name}`
                          )
                        }
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                          stage?.color || "bg-stone-100"
                        }`}
                      >
                        {LEAD_STAGES.map((s) => (
                          <option key={s.key} value={s.key}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="p-4">
                      {permissions.canAssign ? (
                        <select
                          value={lead.assignedToId || ""}
                          onChange={(e) =>
                            updateLead(
                              lead.id,
                              { assignedToId: e.target.value || null },
                              e.target.value
                                ? `Assigned ${lead.name}`
                                : `Unassigned ${lead.name}`
                            )
                          }
                          className="px-2.5 py-1.5 rounded-lg border border-[#E2DAD0] bg-[#FAF8F5] text-xs max-w-[170px]"
                        >
                          <option value="">Unassigned</option>
                          {salesUsers.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name} ({formatRoleLabel(u.role)})
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="inline-flex px-2.5 py-1 rounded-full bg-[#FAF8F5] border border-[#E6DFD3] text-xs font-medium text-[#5D5850]">
                          {lead.assignedTo?.name || "Unassigned"}
                        </span>
                      )}
                    </td>

                    <td className="p-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <a
                          href={`tel:${lead.phone}`}
                          onClick={() => openDrawer(lead, "CALL")}
                          title={`Call ${lead.phone} & Log`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 whitespace-nowrap"
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                          Call
                        </a>
                        <button
                          type="button"
                          onClick={() => openDrawer(lead, "CALL")}
                          className="px-3 py-1.5 rounded-full bg-[#121216] text-white text-xs font-semibold hover:bg-[#26262E] whitespace-nowrap"
                        >
                          Details
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <PaginationControls
        pagination={pagination}
        loading={loadingPage}
        itemLabel="leads"
        onPageChange={(nextPage) =>
          void fetchLeadsPage({
            page: nextPage,
            limit: pagination.limit,
            q: search,
            status: statusFilter,
            temperature: tempFilter,
            locality: localityFilter,
            assignedToId: assigneeFilter,
            dueOnly: onlyFollowUpsDue,
          })
        }
        onLimitChange={(nextLimit) =>
          void fetchLeadsPage({
            page: 1,
            limit: nextLimit,
            q: search,
            status: statusFilter,
            temperature: tempFilter,
            locality: localityFilter,
            assignedToId: assigneeFilter,
            dueOnly: onlyFollowUpsDue,
          })
        }
      />

      {/* Add Client Lead Modal (Marketing / Admin / Super Admin) */}
      {showAddLeadModal && permissions.canCreateLead && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#E6DFD3] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EFE9DF] pb-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#8A6D3B] font-semibold">
                  Lead Capture
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#141418]">
                  Add Client Lead
                </h2>
              </div>
              <button type="button" onClick={() => setShowAddLeadModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateClientLead} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label className="block font-medium text-[#5D5850] mb-1">Client Name *</label>
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Full name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                />
              </div>
              <div>
                <label className="block font-medium text-[#5D5850] mb-1">Phone Number *</label>
                <input
                  required
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="10-digit mobile"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                />
              </div>
              <div>
                <label className="block font-medium text-[#5D5850] mb-1">Email</label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="client@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                />
              </div>
              <div>
                <label className="block font-medium text-[#5D5850] mb-1">City</label>
                <input
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value)}
                  placeholder="Bengaluru"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                />
              </div>
              <div>
                <label className="block font-medium text-[#5D5850] mb-1">
                  Preferred Location / Locality *
                </label>
                <input
                  required
                  list="moksha-locality-list"
                  value={newLocality}
                  onChange={(e) => setNewLocality(e.target.value)}
                  placeholder="e.g. Whitefield, Sarjapur Road"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                />
                <datalist id="moksha-locality-list">
                  {locationOptions.map((loc) => (
                    <option key={loc} value={loc} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block font-medium text-[#5D5850] mb-1">Interested Project</label>
                <select
                  value={newProjectId}
                  onChange={(e) => setNewProjectId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                >
                  <option value="">General / Not Decided</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} {p.localityName ? `(${p.localityName})` : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-[#5D5850] mb-1">BHK / Config</label>
                <input
                  value={newBhk}
                  onChange={(e) => setNewBhk(e.target.value)}
                  placeholder="e.g. 3 BHK"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                />
              </div>
              <div>
                <label className="block font-medium text-[#5D5850] mb-1">Budget</label>
                <input
                  value={newBudget}
                  onChange={(e) => setNewBudget(e.target.value)}
                  placeholder="e.g. ₹1.8 Cr - ₹2.4 Cr"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                />
              </div>
              <div>
                <label className="block font-medium text-[#5D5850] mb-1">Lead Source</label>
                <select
                  value={newSource}
                  onChange={(e) => setNewSource(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                >
                  {LEAD_SOURCES.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-[#5D5850] mb-1">Buying Timeline</label>
                <input
                  value={newTimeline}
                  onChange={(e) => setNewTimeline(e.target.value)}
                  placeholder="e.g. Immediate / 3 Months"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                />
              </div>
              <div>
                <label className="block font-medium text-[#5D5850] mb-1">
                  Follow-Up Status (Hot / Warm / Cold)
                </label>
                <select
                  value={newTemperature}
                  onChange={(e) => setNewTemperature(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                >
                  {LEAD_TEMPERATURES.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.label} — {t.description}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-[#5D5850] mb-1">Client Interest</label>
                <select
                  value={newInterest}
                  onChange={(e) => setNewInterest(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                >
                  {CLIENT_INTEREST_LEVELS.map((i) => (
                    <option key={i.key} value={i.key}>
                      {i.label}
                    </option>
                  ))}
                </select>
              </div>
              {permissions.canAssign && (
                <div className="sm:col-span-2">
                  <label className="block font-medium text-[#5D5850] mb-1">
                    Assign to Sales Executive (Optional)
                  </label>
                  <select
                    value={newAssignedToId}
                    onChange={(e) => setNewAssignedToId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                  >
                    <option value="">Leave Unassigned (assign later)</option>
                    {salesUsers.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({formatRoleLabel(u.role)})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="sm:col-span-2">
                <label className="block font-medium text-[#5D5850] mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Campaign details, client preferences, callback window..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                />
              </div>

              <div className="sm:col-span-2 flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddLeadModal(false)}
                  className="flex-1 py-2.5 rounded-full border border-[#D8CFC0] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingLead}
                  className="flex-1 py-2.5 rounded-full bg-[#121216] text-white font-semibold hover:bg-[#26262E] disabled:opacity-50 whitespace-nowrap"
                >
                  {creatingLead ? "Saving..." : "Save Lead"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lead Detail, Call Log & Site Visit Drawer */}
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
                {(activeLead.preferredLocality || activeLead.city) && (
                  <p className="text-xs text-[#8A6D3B] font-medium mt-1">
                    Location: {[activeLead.preferredLocality, activeLead.city].filter(Boolean).join(", ")}
                  </p>
                )}
              </div>
              <button type="button" onClick={() => setSelectedLeadId(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={`tel:${activeLead.phone}`}
                className="flex-1 min-w-[120px] inline-flex items-center justify-center gap-1.5 py-2 rounded-full border border-[#E6DFD3] text-xs font-semibold hover:border-[#C8A46B]"
              >
                <Phone className="w-3.5 h-3.5 text-[#C8A46B]" /> Dial Client
              </a>
              <a
                href={buildWhatsAppUrl(
                  `Hello ${activeLead.name}, this is Moksha Realty regarding ${
                    activeLead.interestedProjectName || "your property enquiry"
                  }.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-w-[120px] inline-flex items-center justify-center gap-1.5 py-2 rounded-full bg-emerald-800 text-white text-xs font-semibold"
              >
                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
              </a>
              {permissions.canScheduleVisit && (
                <button
                  type="button"
                  onClick={() => setShowVisitForm((v) => !v)}
                  className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 py-2 rounded-full bg-[#FAF8F5] border border-[#C8A46B] text-[#141418] text-xs font-semibold whitespace-nowrap"
                >
                  <CalendarClock className="w-3.5 h-3.5 text-[#8A6D3B]" />
                  {showVisitForm ? "Hide Visit" : "Schedule Visit"}
                </button>
              )}
            </div>

            {showVisitForm && permissions.canScheduleVisit && (
              <form
                onSubmit={handleScheduleVisitFromLead}
                className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#C8A46B]/50 space-y-3 text-xs"
              >
                <h3 className="font-semibold text-[#141418] uppercase tracking-wider text-[11px]">
                  Schedule Site Visit for {activeLead.name}
                </h3>
                <div>
                  <label className="block text-[#5D5850] mb-1">Project</label>
                  <select
                    value={visitProjectId}
                    onChange={(e) => setVisitProjectId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-white"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[#5D5850] mb-1">Visit Date &amp; Time *</label>
                  <input
                    required
                    type="datetime-local"
                    value={visitScheduledAt}
                    onChange={(e) => setVisitScheduledAt(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[#5D5850] mb-1">Pickup / Next Step</label>
                  <input
                    value={visitNextStep}
                    onChange={(e) => setVisitNextStep(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={schedulingVisit}
                  className="w-full py-2 rounded-full bg-[#121216] text-white font-semibold"
                >
                  {schedulingVisit ? "Scheduling..." : "Confirm Site Visit"}
                </button>
              </form>
            )}

            {activeLead.message && (
              <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E6DFD3] text-xs">
                <span className="font-semibold block text-[#8A6D3B] mb-1">Client Message</span>
                {activeLead.message}
              </div>
            )}

            {/* Direct Call Log & Follow-Up Form */}
            <form onSubmit={handleAddActivity} className="space-y-3 border-t border-[#EFE9DF] pt-4 text-xs">
              <h3 className="text-xs uppercase tracking-wider font-semibold text-[#141418]">
                Direct Call Log &amp; Follow-Up Status
              </h3>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-[#6E685F] mb-1">Follow-Up Temp</label>
                  <select
                    value={drawerTemp}
                    onChange={(e) => setDrawerTemp(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] font-semibold"
                  >
                    {LEAD_TEMPERATURES.map((t) => (
                      <option key={t.key} value={t.key}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-[#6E685F] mb-1">Client Interest</label>
                  <select
                    value={drawerInterest}
                    onChange={(e) => setDrawerInterest(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                  >
                    {CLIENT_INTEREST_LEVELS.map((i) => (
                      <option key={i.key} value={i.key}>
                        {i.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-[#6E685F] mb-1">Preferred Location</label>
                <input
                  list="moksha-locality-drawer"
                  value={drawerLocality}
                  onChange={(e) => setDrawerLocality(e.target.value)}
                  placeholder="e.g. Whitefield, North Bengaluru"
                  className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                />
                <datalist id="moksha-locality-drawer">
                  {locationOptions.map((loc) => (
                    <option key={loc} value={loc} />
                  ))}
                </datalist>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={activityType}
                  onChange={(e) => setActivityType(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                >
                  <option value="CALL">Phone Call</option>
                  <option value="WHATSAPP">WhatsApp</option>
                  <option value="EMAIL">Email</option>
                  <option value="NOTE">Internal Note</option>
                </select>
                <select
                  value={activityOutcome}
                  onChange={(e) => setActivityOutcome(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                >
                  {CALL_OUTCOMES.map((outcome) => (
                    <option key={outcome} value={outcome}>
                      {outcome}
                    </option>
                  ))}
                </select>
              </div>

              <textarea
                required={activityType !== "CALL"}
                rows={2}
                value={activityNote}
                onChange={(e) => setActivityNote(e.target.value)}
                placeholder="Call notes, client feedback, budget or location preference..."
                className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
              />
              <div>
                <label className="block text-[11px] text-[#6E685F] mb-1">
                  Next Follow-Up Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  value={nextFollowUp}
                  onChange={(e) => setNextFollowUp(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5]"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-[#121216] text-white text-xs font-semibold whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 text-[#C8A46B]" />
                {saving ? "Saving..." : "Save Log"}
              </button>
            </form>

            {/* Activity Timeline */}
            <div className="space-y-3 border-t border-[#EFE9DF] pt-4">
              <h3 className="text-xs uppercase tracking-wider font-semibold text-[#141418]">
                Activity Timeline ({activeLead.activities.length})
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
