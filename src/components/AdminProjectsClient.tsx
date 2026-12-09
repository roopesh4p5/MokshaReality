"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Eye,
  Archive,
  Trash2,
  Pencil,
  CheckCircle2,
  Star,
  ShieldCheck,
  X,
  FileSpreadsheet,
  Search,
  Image as ImageIcon,
  RefreshCw,
} from "lucide-react";
import { safeJsonParse } from "@/lib/constants";
import { useDialog } from "./DialogProvider";
import { useToast } from "./ToastProvider";
import { ImageUploadManager } from "./ImageUploadManager";
import { ComboboxEntityOption, SmartEntityCombobox } from "./SmartEntityCombobox";
import { PaginationControls } from "./PaginationControls";
import type { PaginationMeta } from "@/lib/pagination";

interface AdminProjectRow {
  id: string;
  title: string;
  slug: string;
  status: string;
  category: string;
  priceDisplay: string;
  priceQualifier: string;
  configurations: string;
  possessionDate: string | null;
  totalLandArea: string | null;
  unitsCount: number | null;
  reraNumber: string | null;
  reraStatus: string;
  isFeatured: boolean;
  publishStatus: string;
  images: string;
  builder: { name: string };
  city: { name: string };
  locality: { name: string };
}

interface SelectOption {
  id: string;
  name: string;
  cityId?: string;
}

interface FloorPlanRow {
  title: string;
  config: string;
  areaSqft: string;
  priceNote: string;
  image: string;
}

interface ProjectFormState {
  title: string;
  builderId: string;
  cityId: string;
  localityId: string;
  address: string;
  latitude: string;
  longitude: string;
  category: string;
  status: string;
  possessionDate: string;
  totalLandArea: string;
  towersCount: string;
  unitsCount: string;
  configurations: string;
  bhkTags: string;
  areaMinSqft: string;
  areaMaxSqft: string;
  priceDisplay: string;
  priceMinLakhs: string;
  priceMaxLakhs: string;
  priceQualifier: string;
  description: string;
  highlightsText: string;
  amenitiesText: string;
  floorPlans: FloorPlanRow[];
  images: string[];
  reraNumber: string;
  reraStatus: string;
  reraSource: string;
  publishStatus: string;
  isFeatured: boolean;
  seoTitle: string;
  seoDescription: string;
}

function emptyFormState(
  builders: SelectOption[],
  cities: SelectOption[],
  localities: SelectOption[]
): ProjectFormState {
  const defaultCityId = cities[0]?.id || "";
  const defaultLocalityId =
    localities.find((l) => l.cityId === defaultCityId)?.id || localities[0]?.id || "";
  return {
    title: "",
    builderId: builders[0]?.id || "",
    cityId: defaultCityId,
    localityId: defaultLocalityId,
    address: "",
    latitude: "",
    longitude: "",
    category: "APARTMENT",
    status: "NEW_LAUNCH",
    possessionDate: "",
    totalLandArea: "",
    towersCount: "",
    unitsCount: "",
    configurations: "",
    bhkTags: "",
    areaMinSqft: "",
    areaMaxSqft: "",
    priceDisplay: "",
    priceMinLakhs: "",
    priceMaxLakhs: "",
    priceQualifier: "INDICATIVE",
    description: "",
    highlightsText: "",
    amenitiesText: "",
    floorPlans: [],
    images: [],
    reraNumber: "",
    reraStatus: "PENDING_VERIFICATION",
    reraSource: "",
    publishStatus: "DRAFT",
    isFeatured: false,
    seoTitle: "",
    seoDescription: "",
  };
}

export function AdminProjectsClient({
  initialProjects,
  initialPagination,
  builders: initialBuilders,
  cities,
  localities: initialLocalities,
}: {
  initialProjects: AdminProjectRow[];
  initialPagination: PaginationMeta;
  builders: SelectOption[];
  cities: SelectOption[];
  localities: SelectOption[];
}) {
  const dialog = useDialog();
  const toast = useToast();
  const [projects, setProjects] = useState(initialProjects);
  const [pagination, setPagination] = useState<PaginationMeta>(initialPagination);
  const [loadingPage, setLoadingPage] = useState(false);
  const [builders, setBuilders] = useState(initialBuilders);
  const [localities, setLocalities] = useState(initialLocalities);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PUBLISHED" | "DRAFT" | "ARCHIVED">("ALL");
  const requestIdRef = useRef(0);
  const hasMountedRef = useRef(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loadingProject, setLoadingProject] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<ProjectFormState>(() =>
    emptyFormState(initialBuilders, cities, initialLocalities)
  );

  const fetchProjectsPage = useCallback(
    async (opts: { page: number; limit: number; q: string; status: string }) => {
      const reqId = ++requestIdRef.current;
      setLoadingPage(true);
      try {
        const params = new URLSearchParams({
          all: "1",
          summary: "1",
          page: String(opts.page),
          limit: String(opts.limit),
        });
        if (opts.q.trim()) params.set("q", opts.q.trim());
        if (opts.status !== "ALL") params.set("publishStatus", opts.status);

        const res = await fetch(`/api/projects?${params.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (reqId !== requestIdRef.current) return;
        setProjects(data.projects || []);
        if (data.pagination) setPagination(data.pagination);
      } catch {
        toast.error("Network error", "Could not load projects.");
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
      void fetchProjectsPage({
        page: 1,
        limit: pagination.limit,
        q: searchQuery,
        status: statusFilter,
      });
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery]);

  const filteredLocalities = useMemo(
    () => localities.filter((l) => !form.cityId || l.cityId === form.cityId),
    [localities, form.cityId]
  );

  const visibleProjects = projects;

  function openCreateModal() {
    setEditingId(null);
    setForm(emptyFormState(builders, cities, localities));
    setModalOpen(true);
  }

  async function openEditModal(projectId: string) {
    setEditingId(projectId);
    setLoadingProject(true);
    setModalOpen(true);

    try {
      const res = await fetch(`/api/projects/${projectId}`);
      if (!res.ok) {
        setModalOpen(false);
        toast.error("Unable to load project", "Could not fetch full project details.");
        return;
      }
      const { project } = await res.json();
      const highlights = safeJsonParse<string[]>(project.highlights, []);
      const amenities = safeJsonParse<string[]>(project.amenities, []);
      const images = safeJsonParse<string[]>(project.images, []);
      const floorPlans = safeJsonParse<FloorPlanRow[]>(project.floorPlans, []);

      setForm({
        title: project.title || "",
        builderId: project.builderId || builders[0]?.id || "",
        cityId: project.cityId || cities[0]?.id || "",
        localityId: project.localityId || "",
        address: project.address || "",
        latitude: project.latitude !== null && project.latitude !== undefined ? String(project.latitude) : "",
        longitude: project.longitude !== null && project.longitude !== undefined ? String(project.longitude) : "",
        category: project.category || "APARTMENT",
        status: project.status || "NEW_LAUNCH",
        possessionDate: project.possessionDate || "",
        totalLandArea: project.totalLandArea || "",
        towersCount: project.towersCount !== null && project.towersCount !== undefined ? String(project.towersCount) : "",
        unitsCount: project.unitsCount !== null && project.unitsCount !== undefined ? String(project.unitsCount) : "",
        configurations: project.configurations || "",
        bhkTags: project.bhkTags || "",
        areaMinSqft: project.areaMinSqft !== null && project.areaMinSqft !== undefined ? String(project.areaMinSqft) : "",
        areaMaxSqft: project.areaMaxSqft !== null && project.areaMaxSqft !== undefined ? String(project.areaMaxSqft) : "",
        priceDisplay: project.priceDisplay || "",
        priceMinLakhs: project.priceMinLakhs !== null && project.priceMinLakhs !== undefined ? String(project.priceMinLakhs) : "",
        priceMaxLakhs: project.priceMaxLakhs !== null && project.priceMaxLakhs !== undefined ? String(project.priceMaxLakhs) : "",
        priceQualifier: project.priceQualifier || "INDICATIVE",
        description: project.description || "",
        highlightsText: highlights.join("\n"),
        amenitiesText: amenities.join(", "),
        floorPlans,
        images,
        reraNumber: project.reraNumber || "",
        reraStatus: project.reraStatus || "PENDING_VERIFICATION",
        reraSource: project.reraSource || "",
        publishStatus: project.publishStatus || "DRAFT",
        isFeatured: Boolean(project.isFeatured),
        seoTitle: project.seoTitle || "",
        seoDescription: project.seoDescription || "",
      });
    } catch {
      setModalOpen(false);
      toast.error("Network error", "Failed to load project details.");
    } finally {
      setLoadingProject(false);
    }
  }

  async function createBuilderByName(name: string): Promise<ComboboxEntityOption | null> {
    const res = await fetch("/api/builders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error("Could not add builder", data.error || "Unable to create builder.");
      return null;
    }
    const b: SelectOption = data.builder;
    setBuilders((prev) =>
      prev.some((x) => x.id === b.id) ? prev : [...prev, b].sort((a, z) => a.name.localeCompare(z.name))
    );
    toast.success(`Added builder "${b.name}"`);
    return b;
  }

  async function createLocalityByName(name: string): Promise<ComboboxEntityOption | null> {
    if (!form.cityId) return null;
    const res = await fetch("/api/localities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, cityId: form.cityId }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error("Could not add locality", data.error || "Unable to create locality.");
      return null;
    }
    const loc: SelectOption = data.locality;
    setLocalities((prev) =>
      prev.some((x) => x.id === loc.id) ? prev : [...prev, loc].sort((a, z) => a.name.localeCompare(z.name))
    );
    toast.success(`Added locality "${loc.name}"`);
    return loc;
  }

  function addFloorPlanRow() {
    setForm((prev) => ({
      ...prev,
      floorPlans: [
        ...prev.floorPlans,
        { title: "", config: "", areaSqft: "", priceNote: "", image: "" },
      ],
    }));
  }

  function updateFloorPlanRow(index: number, field: keyof FloorPlanRow, value: string) {
    setForm((prev) => ({
      ...prev,
      floorPlans: prev.floorPlans.map((fp, i) => (i === index ? { ...fp, [field]: value } : fp)),
    }));
  }

  function removeFloorPlanRow(index: number) {
    setForm((prev) => ({
      ...prev,
      floorPlans: prev.floorPlans.filter((_, i) => i !== index),
    }));
  }

  async function handleSubmitProject(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) return;
    if (!form.builderId || !form.cityId || !form.localityId) {
      toast.warning("Missing required selection", "Please select or add a Builder, City, and Locality.");
      return;
    }

    setSaving(true);
    try {
      const highlights = form.highlightsText
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const amenities = form.amenitiesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const cleanFloorPlans = form.floorPlans
        .filter((fp) => fp.title.trim() || fp.config.trim() || fp.areaSqft.trim() || fp.priceNote.trim())
        .map((fp) => ({
          ...fp,
          image: fp.image || form.images[0] || "",
        }));

      const payload = {
        title: form.title.trim(),
        builderId: form.builderId,
        cityId: form.cityId,
        localityId: form.localityId,
        address: form.address.trim(),
        latitude: form.latitude ? Number(form.latitude) : 12.9716,
        longitude: form.longitude ? Number(form.longitude) : 77.5946,
        category: form.category,
        status: form.status,
        possessionDate: form.possessionDate.trim() || null,
        totalLandArea: form.totalLandArea.trim() || null,
        towersCount: form.towersCount ? Number(form.towersCount) : null,
        unitsCount: form.unitsCount ? Number(form.unitsCount) : null,
        configurations: form.configurations.trim() || "On Request",
        bhkTags: form.bhkTags.trim(),
        areaMinSqft: form.areaMinSqft ? Number(form.areaMinSqft) : null,
        areaMaxSqft: form.areaMaxSqft ? Number(form.areaMaxSqft) : null,
        priceDisplay: form.priceDisplay.trim() || "Price on Request",
        priceMinLakhs: form.priceMinLakhs ? Number(form.priceMinLakhs) : null,
        priceMaxLakhs: form.priceMaxLakhs ? Number(form.priceMaxLakhs) : null,
        priceQualifier: form.priceQualifier,
        description: form.description.trim(),
        highlights,
        amenities,
        floorPlans: cleanFloorPlans,
        images: form.images,
        reraNumber: form.reraNumber.trim() || null,
        reraStatus: form.reraStatus,
        reraSource: form.reraSource.trim() || null,
        publishStatus: form.publishStatus,
        isFeatured: form.isFeatured,
        seoTitle: form.seoTitle.trim() || undefined,
        seoDescription: form.seoDescription.trim() || undefined,
      };

      const url = editingId ? `/api/projects/${editingId}` : "/api/projects";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        toast.error(
          editingId ? "Unable to update project" : "Unable to create project",
          data.error || "Please verify your inputs and try again."
        );
        return;
      }

      const savedRow: AdminProjectRow = {
        id: data.project.id,
        title: data.project.title,
        slug: data.project.slug,
        status: data.project.status,
        category: data.project.category,
        priceDisplay: data.project.priceDisplay,
        priceQualifier: data.project.priceQualifier,
        configurations: data.project.configurations,
        possessionDate: data.project.possessionDate,
        totalLandArea: data.project.totalLandArea,
        unitsCount: data.project.unitsCount,
        reraNumber: data.project.reraNumber,
        reraStatus: data.project.reraStatus,
        isFeatured: data.project.isFeatured,
        publishStatus: data.project.publishStatus,
        images: data.project.images,
        builder: data.project.builder,
        city: data.project.city,
        locality: data.project.locality,
      };

      if (editingId) {
        setProjects((prev) => prev.map((p) => (p.id === editingId ? savedRow : p)));
        toast.success(`Updated "${savedRow.title}"`);
      } else {
        toast.success(`Created "${savedRow.title}"`);
        void fetchProjectsPage({
          page: 1,
          limit: pagination.limit,
          q: searchQuery,
          status: statusFilter,
        });
      }

      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function patchProject(id: string, data: Record<string, unknown>) {
    const res = await fetch(`/api/projects/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...data } : p)));
      toast.success("Project updated");
    } else {
      toast.error("Update failed", "Could not update project.");
    }
  }

  async function archiveProject(id: string) {
    const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
    if (res.ok) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === id ? { ...p, publishStatus: "ARCHIVED", isFeatured: false } : p
        )
      );
      toast.success("Project archived");
    } else {
      toast.error("Archive failed", "Could not archive project.");
    }
  }

  async function deleteProjectPermanently(project: AdminProjectRow) {
    const confirmed = await dialog.confirm({
      title: "Delete Project Permanently?",
      message: `Permanently delete "${project.title}" from the database?`,
      note: "Any linked leads or site visits are preserved. Use Archive instead if you want to keep it hidden.",
      confirmLabel: "Delete Project",
      cancelLabel: "Cancel",
      tone: "danger",
    });
    if (!confirmed) return;

    const res = await fetch(`/api/projects/${project.id}?permanent=1`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast.success(`Deleted "${project.title}"`);
      void fetchProjectsPage({
        page: pagination.page,
        limit: pagination.limit,
        q: searchQuery,
        status: statusFilter,
      });
    } else {
      toast.error("Unable to delete project", "Something went wrong while deleting this project.");
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#8A6D3B] font-semibold">
            Project &amp; Inventory CMS
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141418]">
            Manage Projects ({pagination.total})
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/app/admin/projects/bulk-upload"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#D8CFC0] bg-white text-[#141418] text-xs font-semibold hover:border-[#C8A46B] whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#8A6D3B]" />
            Bulk Upload
          </Link>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#121216] text-[#FAF8F5] text-xs font-semibold hover:bg-[#26262E] whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-[#C8A46B]" />
            New Project
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-[#E6DFD3] rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-[#8A8377] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by project, builder, or locality..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs sm:text-sm focus:outline-none focus:border-[#C8A46B]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(["ALL", "PUBLISHED", "DRAFT", "ARCHIVED"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                void fetchProjectsPage({
                  page: 1,
                  limit: pagination.limit,
                  q: searchQuery,
                  status: st,
                });
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                statusFilter === st
                  ? "bg-[#121216] text-white"
                  : "bg-[#FAF8F5] text-[#5D5850] hover:bg-[#EFE9DF]"
              }`}
            >
              {st === "ALL" ? "All" : st}
            </button>
          ))}
        </div>
      </div>

      {/* Create / Edit Scrollable Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm overflow-y-auto p-3 sm:p-6 flex items-start justify-center"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSubmitProject}
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#E6DFD3] rounded-3xl max-w-4xl w-full my-2 sm:my-6 max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
          >
            {/* Sticky Modal Header */}
            <div className="px-6 py-4 border-b border-[#EFE9DF] flex items-center justify-between shrink-0 bg-white">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#141418]">
                  {editingId ? "Edit Project Details" : "Add New Project"}
                </h2>
                <p className="text-xs text-[#6E685F]">
                  Fill in project specs, dimensions &amp; pricing, and upload plot/project images.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-full hover:bg-[#FAF8F5] text-[#5D5850]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {loadingProject ? (
                <div className="py-16 text-center text-sm text-[#5D5850] flex items-center justify-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-[#8A6D3B]" />
                  Loading project details...
                </div>
              ) : (
                <>
                  {/* 1. Identity & Location */}
                  <section className="space-y-3">
                    <h3 className="text-xs uppercase tracking-widest text-[#8A6D3B] font-semibold">
                      1. Project Identity &amp; Location
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium mb-1">Project Name *</label>
                        <input
                          required
                          placeholder="e.g. Provident Botanico"
                          value={form.title}
                          onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium mb-1">Builder / Developer *</label>
                        <SmartEntityCombobox
                          entityLabel="Builder"
                          options={builders}
                          selectedId={form.builderId || null}
                          placeholder="Type to search or add builder..."
                          onSelect={(opt) => setForm((p) => ({ ...p, builderId: opt.id }))}
                          onCreateNew={createBuilderByName}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-medium mb-1">City *</label>
                        <select
                          value={form.cityId}
                          onChange={(e) => {
                            const nextCity = e.target.value;
                            const firstLoc = localities.find((l) => l.cityId === nextCity);
                            setForm((p) => ({
                              ...p,
                              cityId: nextCity,
                              localityId: firstLoc?.id || "",
                            }));
                          }}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        >
                          {cities.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium mb-1">Locality *</label>
                        <SmartEntityCombobox
                          entityLabel="Locality"
                          options={filteredLocalities}
                          selectedId={form.localityId || null}
                          placeholder="Type locality (e.g. Hebbal)..."
                          onSelect={(opt) => setForm((p) => ({ ...p, localityId: opt.id }))}
                          onCreateNew={createLocalityByName}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium mb-1">Type / Category</label>
                        <select
                          value={form.category}
                          onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        >
                          <option value="APARTMENT">Apartment</option>
                          <option value="VILLA">Villa</option>
                          <option value="PLOT">Plot</option>
                          <option value="TOWNSHIP">Township</option>
                          <option value="COMMERCIAL">Commercial</option>
                          <option value="INDEPENDENT_HOUSE">Independent House</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium mb-1">Full Location / Address *</label>
                        <input
                          required
                          placeholder="e.g. Soukya Road, Whitefield, Bengaluru"
                          value={form.address}
                          onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Latitude (Map)</label>
                        <input
                          type="number"
                          step="any"
                          placeholder="12.9716"
                          value={form.latitude}
                          onChange={(e) => setForm((p) => ({ ...p, latitude: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Longitude (Map)</label>
                        <input
                          type="number"
                          step="any"
                          placeholder="77.5946"
                          value={form.longitude}
                          onChange={(e) => setForm((p) => ({ ...p, longitude: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        />
                      </div>
                    </div>
                  </section>

                  {/* 2. Land Scale, Stage & Possession */}
                  <section className="space-y-3 pt-4 border-t border-[#EFE9DF]">
                    <h3 className="text-xs uppercase tracking-widest text-[#8A6D3B] font-semibold">
                      2. Stage, Possession &amp; Total Land Scale
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-medium mb-1">Stage / Launch Status</label>
                        <select
                          value={form.status}
                          onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        >
                          <option value="PRE_LAUNCH">Pre-Launch</option>
                          <option value="NEW_LAUNCH">New Launch</option>
                          <option value="UNDER_CONSTRUCTION">Under Construction</option>
                          <option value="READY_TO_MOVE">Ready to Move</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Possession Date</label>
                        <input
                          placeholder="e.g. Dec 2027 (RERA: 2028)"
                          value={form.possessionDate}
                          onChange={(e) => setForm((p) => ({ ...p, possessionDate: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Total Land Area</label>
                        <input
                          placeholder="e.g. 17 Acres"
                          value={form.totalLandArea}
                          onChange={(e) => setForm((p) => ({ ...p, totalLandArea: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-xs font-medium mb-1">Towers Count</label>
                        <input
                          type="number"
                          placeholder="e.g. 9"
                          value={form.towersCount}
                          onChange={(e) => setForm((p) => ({ ...p, towersCount: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Total Units</label>
                        <input
                          type="number"
                          placeholder="e.g. 1275"
                          value={form.unitsCount}
                          onChange={(e) => setForm((p) => ({ ...p, unitsCount: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Min Area (sq.ft)</label>
                        <input
                          type="number"
                          placeholder="e.g. 986"
                          value={form.areaMinSqft}
                          onChange={(e) => setForm((p) => ({ ...p, areaMinSqft: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Max Area (sq.ft)</label>
                        <input
                          type="number"
                          placeholder="e.g. 1480"
                          value={form.areaMaxSqft}
                          onChange={(e) => setForm((p) => ({ ...p, areaMaxSqft: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        />
                      </div>
                    </div>
                  </section>

                  {/* 3. Dimensions & Pricing */}
                  <section className="space-y-3 pt-4 border-t border-[#EFE9DF]">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs uppercase tracking-widest text-[#8A6D3B] font-semibold">
                        3. Dimensions &amp; Prices
                      </h3>
                      <button
                        type="button"
                        onClick={addFloorPlanRow}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-[#D8CFC0] text-xs font-semibold hover:border-[#C8A46B]"
                      >
                        <Plus className="w-3.5 h-3.5 text-[#8A6D3B]" />
                        Add Unit Variant
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-medium mb-1">Price Display *</label>
                        <input
                          required
                          placeholder="e.g. ₹89.99 L – ₹1.42 Cr+"
                          value={form.priceDisplay}
                          onChange={(e) => setForm((p) => ({ ...p, priceDisplay: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Configurations Summary *</label>
                        <input
                          required
                          placeholder="e.g. 2 & 3 BHK"
                          value={form.configurations}
                          onChange={(e) => setForm((p) => ({ ...p, configurations: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Price Qualifier</label>
                        <select
                          value={form.priceQualifier}
                          onChange={(e) => setForm((p) => ({ ...p, priceQualifier: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        >
                          <option value="INDICATIVE">Indicative</option>
                          <option value="CONFIRMED">Confirmed</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-medium mb-1">Min Price (₹ Lakhs)</label>
                        <input
                          type="number"
                          step="0.01"
                          placeholder="e.g. 89.99"
                          value={form.priceMinLakhs}
                          onChange={(e) => setForm((p) => ({ ...p, priceMinLakhs: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Max Price (₹ Lakhs)</label>
                        <input
                          type="number"
                          step="0.01"
                          placeholder="e.g. 142"
                          value={form.priceMaxLakhs}
                          onChange={(e) => setForm((p) => ({ ...p, priceMaxLakhs: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">Filter BHK Tags (comma-separated)</label>
                        <input
                          placeholder="e.g. 2,3 or PLOT"
                          value={form.bhkTags}
                          onChange={(e) => setForm((p) => ({ ...p, bhkTags: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        />
                      </div>
                    </div>

                    {form.floorPlans.length > 0 && (
                      <div className="space-y-2 pt-1">
                        {form.floorPlans.map((fp, idx) => (
                          <div
                            key={idx}
                            className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3 rounded-2xl bg-[#FAF8F5] border border-[#E6DFD3] items-center"
                          >
                            <input
                              placeholder="Label (e.g. 2 BHK Comfort)"
                              value={fp.title}
                              onChange={(e) => updateFloorPlanRow(idx, "title", e.target.value)}
                              className="sm:col-span-4 px-2.5 py-1.5 rounded-lg border border-[#E2DAD0] bg-white text-xs"
                            />
                            <input
                              placeholder="BHK (e.g. 2 BHK)"
                              value={fp.config}
                              onChange={(e) => updateFloorPlanRow(idx, "config", e.target.value)}
                              className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-[#E2DAD0] bg-white text-xs"
                            />
                            <input
                              placeholder="Area (e.g. 986 sq.ft)"
                              value={fp.areaSqft}
                              onChange={(e) => updateFloorPlanRow(idx, "areaSqft", e.target.value)}
                              className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-[#E2DAD0] bg-white text-xs"
                            />
                            <input
                              placeholder="Price (e.g. ₹89.99 L+)"
                              value={fp.priceNote}
                              onChange={(e) => updateFloorPlanRow(idx, "priceNote", e.target.value)}
                              className="sm:col-span-3 px-2.5 py-1.5 rounded-lg border border-[#E2DAD0] bg-white text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => removeFloorPlanRow(idx)}
                              className="sm:col-span-1 p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg justify-self-end"
                              title="Remove Variant"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* 4. Project Specifications, Highlights & Amenities */}
                  <section className="space-y-3 pt-4 border-t border-[#EFE9DF]">
                    <h3 className="text-xs uppercase tracking-widest text-[#8A6D3B] font-semibold">
                      4. Project Specifications &amp; Amenities
                    </h3>
                    <div>
                      <label className="block text-xs font-medium mb-1">Overview / Description *</label>
                      <textarea
                        required
                        rows={3}
                        placeholder="Summarize the project architecture, connectivity, and key value proposition..."
                        value={form.description}
                        onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium mb-1">
                          Key Specifications / Highlights (one per line)
                        </label>
                        <textarea
                          rows={4}
                          placeholder={"20,000 sq.ft Clubhouse\n70%+ Open Space\nVastu - North & East"}
                          value={form.highlightsText}
                          onChange={(e) => setForm((p) => ({ ...p, highlightsText: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">
                          Amenities (comma-separated)
                        </label>
                        <textarea
                          rows={4}
                          placeholder="Clubhouse, Swimming Pool, Landscaped Gardens, 24/7 Security"
                          value={form.amenitiesText}
                          onChange={(e) => setForm((p) => ({ ...p, amenitiesText: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        />
                      </div>
                    </div>
                  </section>

                  {/* 5. Upload Project / Plot Images */}
                  <section className="space-y-3 pt-4 border-t border-[#EFE9DF]">
                    <h3 className="text-xs uppercase tracking-widest text-[#8A6D3B] font-semibold">
                      5. Project / Plot Media Gallery
                    </h3>
                    <ImageUploadManager
                      images={form.images}
                      onChange={(nextImages) => setForm((p) => ({ ...p, images: nextImages }))}
                    />
                  </section>

                  {/* 6. RERA & Publishing */}
                  <section className="space-y-3 pt-4 border-t border-[#EFE9DF]">
                    <h3 className="text-xs uppercase tracking-widest text-[#8A6D3B] font-semibold">
                      6. RERA &amp; Publish Settings
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-medium mb-1">Project RERA Number</label>
                        <input
                          placeholder="Optional until allotted"
                          value={form.reraNumber}
                          onChange={(e) => setForm((p) => ({ ...p, reraNumber: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">RERA Verification Status</label>
                        <select
                          value={form.reraStatus}
                          onChange={(e) => setForm((p) => ({ ...p, reraStatus: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        >
                          <option value="PENDING_VERIFICATION">Pending Verification</option>
                          <option value="VERIFIED">Verified</option>
                          <option value="NOT_APPLICABLE">Not Applicable</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">RERA Source</label>
                        <input
                          placeholder="e.g. Karnataka RERA Portal"
                          value={form.reraSource}
                          onChange={(e) => setForm((p) => ({ ...p, reraSource: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium mb-1">Publish Status</label>
                        <select
                          value={form.publishStatus}
                          onChange={(e) => setForm((p) => ({ ...p, publishStatus: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        >
                          <option value="PUBLISHED">Published (Live on Website)</option>
                          <option value="DRAFT">Draft (Admin Review Only)</option>
                          <option value="ARCHIVED">Archived</option>
                        </select>
                      </div>
                      <div className="flex items-end pb-2">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#141418] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={form.isFeatured}
                            onChange={(e) => setForm((p) => ({ ...p, isFeatured: e.target.checked }))}
                            className="accent-[#121216] w-4 h-4"
                          />
                          Feature on Homepage
                        </label>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium mb-1">SEO Title (Optional)</label>
                        <input
                          placeholder="Auto-generated if left blank"
                          value={form.seoTitle}
                          onChange={(e) => setForm((p) => ({ ...p, seoTitle: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">SEO Meta Description (Optional)</label>
                        <input
                          placeholder="Auto-generated if left blank"
                          value={form.seoDescription}
                          onChange={(e) => setForm((p) => ({ ...p, seoDescription: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                        />
                      </div>
                    </div>
                  </section>
                </>
              )}
            </div>

            {/* Sticky Modal Footer */}
            <div className="px-6 py-4 border-t border-[#EFE9DF] bg-[#FAF8F5] flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-5 py-2.5 rounded-full border border-[#D8CFC0] bg-white text-xs font-semibold text-[#141418]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || loadingProject}
                className="px-6 py-2.5 rounded-full bg-[#121216] text-white text-xs font-semibold hover:bg-[#26262E] disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingId
                  ? "Save Project Changes"
                  : "Create Project"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Projects Table */}
      <div className="bg-white border border-[#E6DFD3] rounded-2xl overflow-x-auto shadow-sm">
        <table className="w-full text-left text-xs sm:text-sm min-w-[900px]">
          <thead className="bg-[#FAF8F5] border-b border-[#E6DFD3] text-[11px] uppercase tracking-wider text-[#6E685F]">
            <tr>
              <th className="p-4">Project &amp; Location</th>
              <th className="p-4">Photos</th>
              <th className="p-4">Price / Qualifier</th>
              <th className="p-4">Stage</th>
              <th className="p-4">Project RERA</th>
              <th className="p-4">Publish Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE9DF]">
            {visibleProjects.map((p) => {
              const imgs = safeJsonParse<string[]>(p.images, []);
              return (
                <tr key={p.id} className="hover:bg-[#FAF8F5]/60">
                  <td className="p-4">
                    <p className="font-semibold text-[#141418]">{p.title}</p>
                    <p className="text-xs text-[#6E685F]">
                      {p.builder.name} · {p.locality.name}, {p.city.name}
                    </p>
                  </td>
                  <td className="p-4">
                    <button
                      type="button"
                      onClick={() => void openEditModal(p.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5D5850] hover:text-[#141418]"
                      title="Manage Project Photos"
                    >
                      {imgs[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={imgs[0]}
                          alt={p.title}
                          className="w-9 h-7 rounded-md object-cover border border-[#E6DFD3]"
                        />
                      ) : (
                        <span className="w-9 h-7 rounded-md bg-[#FAF8F5] border border-[#E6DFD3] flex items-center justify-center text-[#8A8377]">
                          <ImageIcon className="w-3.5 h-3.5" />
                        </span>
                      )}
                      <span>{imgs.length}</span>
                    </button>
                  </td>
                  <td className="p-4">
                    <p className="font-medium text-[#141418]">{p.priceDisplay}</p>
                    <span className="text-[10px] uppercase tracking-wider text-[#8A6D3B]">
                      {p.priceQualifier}
                    </span>
                  </td>
                  <td className="p-4 text-xs">{p.status.replace(/_/g, " ")}</td>
                  <td className="p-4 text-xs">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        p.reraStatus === "VERIFIED"
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      <ShieldCheck className="w-3 h-3" />
                      {p.reraStatus}
                    </span>
                    {p.reraNumber && (
                      <span className="block font-mono text-[10px] text-[#6E685F] mt-1">
                        {p.reraNumber}
                      </span>
                    )}
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        p.publishStatus === "PUBLISHED"
                          ? "bg-emerald-100 text-emerald-900"
                          : p.publishStatus === "DRAFT"
                          ? "bg-amber-100 text-amber-900"
                          : "bg-stone-200 text-stone-700"
                      }`}
                    >
                      {p.publishStatus}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        title="Edit Project & Upload Photos"
                        onClick={() => void openEditModal(p.id)}
                        className="p-1.5 rounded-lg border border-[#E6DFD3] text-[#141418] hover:border-[#C8A46B]"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Toggle Featured"
                        onClick={() => patchProject(p.id, { isFeatured: !p.isFeatured })}
                        className={`p-1.5 rounded-lg border ${
                          p.isFeatured
                            ? "bg-[#C8A46B]/20 border-[#C8A46B] text-[#8A6D3B]"
                            : "border-[#E6DFD3] text-[#8A8377]"
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${p.isFeatured ? "fill-current" : ""}`} />
                      </button>
                      {p.publishStatus !== "PUBLISHED" ? (
                        <button
                          type="button"
                          onClick={() => patchProject(p.id, { publishStatus: "PUBLISHED" })}
                          className="px-2.5 py-1 rounded-lg bg-emerald-800 text-white text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Publish
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => patchProject(p.id, { publishStatus: "DRAFT" })}
                          className="px-2.5 py-1 rounded-lg border border-[#E6DFD3] text-[11px] font-semibold"
                        >
                          Unpublish
                        </button>
                      )}
                      <button
                        type="button"
                        title="Archive Project"
                        onClick={() => archiveProject(p.id)}
                        className="p-1.5 rounded-lg border border-[#E6DFD3] text-[#6E685F] hover:text-amber-700"
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Delete Project Permanently"
                        onClick={() => deleteProjectPermanently(p)}
                        className="p-1.5 rounded-lg border border-[#E6DFD3] text-[#6E685F] hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <Link
                        href={`/projects/${p.slug}`}
                        target="_blank"
                        className="p-1.5 rounded-lg border border-[#E6DFD3] text-[#141418]"
                        title="View Public Page"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <PaginationControls
        pagination={pagination}
        loading={loadingPage}
        itemLabel="projects"
        onPageChange={(nextPage) =>
          void fetchProjectsPage({
            page: nextPage,
            limit: pagination.limit,
            q: searchQuery,
            status: statusFilter,
          })
        }
        onLimitChange={(nextLimit) =>
          void fetchProjectsPage({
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
