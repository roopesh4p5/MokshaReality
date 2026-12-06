"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Plus, Eye, Archive, Trash2, CheckCircle2, Star, ShieldCheck, X, FileSpreadsheet } from "lucide-react";

interface AdminProjectRow {
  id: string;
  title: string;
  slug: string;
  status: string;
  category: string;
  priceDisplay: string;
  priceQualifier: string;
  configurations: string;
  reraNumber: string | null;
  reraStatus: string;
  isFeatured: boolean;
  publishStatus: string;
  builder: { name: string };
  city: { name: string };
  locality: { name: string };
}

interface SelectOption {
  id: string;
  name: string;
  cityId?: string;
}

export function AdminProjectsClient({
  initialProjects,
  builders,
  cities,
  localities,
}: {
  initialProjects: AdminProjectRow[];
  builders: SelectOption[];
  cities: SelectOption[];
  localities: SelectOption[];
}) {
  const [projects, setProjects] = useState(initialProjects);
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Create form fields
  const [title, setTitle] = useState("");
  const [builderId, setBuilderId] = useState(builders[0]?.id || "");
  const [cityId, setCityId] = useState(cities[0]?.id || "");
  const [localityId, setLocalityId] = useState(
    localities.find((l) => l.cityId === cities[0]?.id)?.id || localities[0]?.id || ""
  );
  const [address, setAddress] = useState("");
  const [category, setCategory] = useState("APARTMENT");
  const [status, setStatus] = useState("NEW_LAUNCH");
  const [priceDisplay, setPriceDisplay] = useState("₹1.50 Cr* Onwards");
  const [priceQualifier, setPriceQualifier] = useState("INDICATIVE");
  const [configurations, setConfigurations] = useState("3 & 4 BHK");
  const [possessionDate, setPossessionDate] = useState("Dec 2029");
  const [reraNumber, setReraNumber] = useState("");
  const [reraStatus, setReraStatus] = useState("PENDING_VERIFICATION");
  const [reraSource, setReraSource] = useState("Developer Brief");
  const [description, setDescription] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [imagePath, setImagePath] = useState("/images/project-whitefield-towers.jpg");
  const [publishStatus, setPublishStatus] = useState("PUBLISHED");

  const filteredLocalities = localities.filter((l) => l.cityId === cityId);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          builderId,
          cityId,
          localityId,
          address,
          category,
          status,
          priceDisplay,
          priceQualifier,
          configurations,
          bhkTags: "2,3,4",
          possessionDate,
          reraNumber: reraNumber || null,
          reraStatus,
          reraSource,
          description,
          seoTitle: seoTitle || undefined,
          seoDescription: seoDescription || undefined,
          images: [imagePath],
          publishStatus,
          isFeatured: true,
        }),
      });
      if (res.ok) {
        window.location.reload();
      } else {
        alert("Unable to create project.");
      }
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
      setProjects((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...data } : p))
      );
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
    }
  }

  async function deleteProjectPermanently(project: AdminProjectRow) {
    if (
      !window.confirm(
        `Permanently delete "${project.title}"? This removes the project from the database (any linked leads or site visits are preserved). Use Archive instead if you want to keep it hidden.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/projects/${project.id}?permanent=1`, {
      method: "DELETE",
    });
    if (res.ok) {
      setProjects((prev) => prev.filter((p) => p.id !== project.id));
    } else {
      alert("Unable to delete project.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#8A6D3B] font-semibold">
            Project &amp; SEO CMS
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141418]">
            Manage Projects ({projects.length})
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/app/admin/projects/bulk-upload"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#D8CFC0] bg-white text-[#141418] text-xs font-semibold hover:border-[#C8A46B]"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#8A6D3B]" />
            Bulk Upload Excel / CSV
          </Link>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#121216] text-[#FAF8F5] text-xs font-semibold hover:bg-[#26262E]"
          >
            <Plus className="w-4 h-4 text-[#C8A46B]" />
            New Project
          </button>
        </div>
      </div>

      {/* Create Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleCreate}
            className="bg-white border border-[#E6DFD3] rounded-3xl max-w-2xl w-full p-6 space-y-4 my-8 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold">Add New Project</h2>
              <button type="button" onClick={() => setCreateOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Project Name *</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Builder *</label>
                <select
                  value={builderId}
                  onChange={(e) => setBuilderId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                >
                  {builders.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">City *</label>
                <select
                  value={cityId}
                  onChange={(e) => {
                    const nextCity = e.target.value;
                    setCityId(nextCity);
                    const firstLoc = localities.find((l) => l.cityId === nextCity);
                    if (firstLoc) setLocalityId(firstLoc.id);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                >
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Locality *</label>
                <select
                  value={localityId}
                  onChange={(e) => setLocalityId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                >
                  {filteredLocalities.map((l) => (
                    <option key={l.id} value={l.id}>{l.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                >
                  <option value="APARTMENT">Apartment</option>
                  <option value="VILLA">Villa</option>
                  <option value="PLOT">Plot</option>
                  <option value="TOWNSHIP">Township</option>
                  <option value="COMMERCIAL">Commercial</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Launch Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                >
                  <option value="PRE_LAUNCH">Pre-Launch</option>
                  <option value="NEW_LAUNCH">New Launch</option>
                  <option value="UNDER_CONSTRUCTION">Under Construction</option>
                  <option value="READY_TO_MOVE">Ready to Move</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Price Display *</label>
                <input
                  required
                  value={priceDisplay}
                  onChange={(e) => setPriceDisplay(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Price Qualifier</label>
                <select
                  value={priceQualifier}
                  onChange={(e) => setPriceQualifier(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                >
                  <option value="INDICATIVE">Indicative</option>
                  <option value="CONFIRMED">Confirmed</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Configurations</label>
                <input
                  value={configurations}
                  onChange={(e) => setConfigurations(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Possession</label>
                <input
                  value={possessionDate}
                  onChange={(e) => setPossessionDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Cover Photo</label>
                <select
                  value={imagePath}
                  onChange={(e) => setImagePath(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                >
                  <option value="/images/project-whitefield-towers.jpg">Luxury High-Rise</option>
                  <option value="/images/project-hebbal-penthouse.jpg">Lakefront Tower</option>
                  <option value="/images/project-devanahalli-villas.jpg">Gated Villas</option>
                  <option value="/images/project-kanakapura-plots.jpg">Plotted Estate</option>
                  <option value="/images/project-sarjapur-enclave.jpg">Residential Enclave</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Project RERA Number</label>
                <input
                  value={reraNumber}
                  onChange={(e) => setReraNumber(e.target.value)}
                  placeholder="Optional until approved"
                  className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">RERA Verification Status</label>
                <select
                  value={reraStatus}
                  onChange={(e) => setReraStatus(e.target.value)}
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
                  value={reraSource}
                  onChange={(e) => setReraSource(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Address</label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Description *</label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">SEO Title</label>
                <input
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Publish Status</label>
                <select
                  value={publishStatus}
                  onChange={(e) => setPublishStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
                >
                  <option value="PUBLISHED">Publish Immediately</option>
                  <option value="DRAFT">Save as Draft</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">SEO Meta Description</label>
              <input
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 rounded-full bg-[#121216] text-white text-sm font-semibold"
            >
              {saving ? "Saving Project..." : "Create Project"}
            </button>
          </form>
        </div>
      )}

      {/* Projects Table */}
      <div className="bg-white border border-[#E6DFD3] rounded-2xl overflow-x-auto shadow-sm">
        <table className="w-full text-left text-xs sm:text-sm min-w-[820px]">
          <thead className="bg-[#FAF8F5] border-b border-[#E6DFD3] text-[11px] uppercase tracking-wider text-[#6E685F]">
            <tr>
              <th className="p-4">Project &amp; Location</th>
              <th className="p-4">Price / Qualifier</th>
              <th className="p-4">Stage</th>
              <th className="p-4">Project RERA</th>
              <th className="p-4">Publish Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE9DF]">
            {projects.map((p) => (
              <tr key={p.id} className="hover:bg-[#FAF8F5]/60">
                <td className="p-4">
                  <p className="font-semibold text-[#141418]">{p.title}</p>
                  <p className="text-xs text-[#6E685F]">
                    {p.builder.name} · {p.locality.name}, {p.city.name}
                  </p>
                </td>
                <td className="p-4">
                  <p className="font-medium text-[#141418]">{p.priceDisplay}</p>
                  <span className="text-[10px] uppercase tracking-wider text-[#8A6D3B]">
                    {p.priceQualifier}
                  </span>
                </td>
                <td className="p-4 text-xs">{p.status.replace("_", " ")}</td>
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
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
