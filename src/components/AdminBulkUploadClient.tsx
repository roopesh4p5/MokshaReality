"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import * as XLSX from "xlsx";
import {
  Upload,
  FileSpreadsheet,
  AlertTriangle,
  CopyCheck,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Download,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  RefreshCw,
  ClipboardPaste,
  Building2,
  Layers,
  Ban,
} from "lucide-react";
import { ImageUploadManager } from "./ImageUploadManager";
import { ComboboxEntityOption, SmartEntityCombobox } from "./SmartEntityCombobox";
import { useToast } from "./ToastProvider";
import {
  CanonicalColumnKey,
  ColumnMapping,
  LookupBuilder,
  LookupCity,
  LookupLocality,
  ParsedProjectCandidate,
  PreviewRowResult,
  inferColumnMapping,
} from "@/lib/excel-project-parser";

type Step = 1 | 2 | 3 | 4;
type RowAction = "CREATE" | "UPDATE" | "SKIP";
type PublishStatus = "PUBLISHED" | "DRAFT" | "ARCHIVED";

interface EditablePreviewItem {
  rowIndex: number;
  action: RowAction;
  targetProjectId?: string;
  publishStatus: PublishStatus;
  candidate: ParsedProjectCandidate;
  duplicate: PreviewRowResult["duplicate"];
}

interface PreviewSummary {
  totalRows: number;
  newCount: number;
  exactDbDuplicates: number;
  similarDbDuplicates: number;
  inSheetDuplicates: number;
  soldOutCount: number;
  newBuildersToCreate: string[];
}

interface CommitResponse {
  created: { id: string; title: string; slug: string; publishStatus: string }[];
  updated: { id: string; title: string; slug: string; publishStatus: string }[];
  skippedCount: number;
  createdBuilders: { id: string; name: string }[];
  errors: { rowIndex: number; title: string; error: string }[];
}

const MAPPABLE_FIELDS: { key: CanonicalColumnKey; label: string; required?: boolean; hint: string }[] = [
  { key: "title", label: "Project Name", required: true, hint: "e.g. Projet Name, Project Title" },
  { key: "type", label: "Type / Category", hint: "e.g. Apartment, Villa, Plot, SOLD OUT" },
  { key: "location", label: "Location / Address", hint: "e.g. Soukya Road, Whitefield" },
  { key: "possessionDate", label: "Possession Dates", hint: "e.g. DEC 2027, Pre Launch" },
  { key: "totalLand", label: "Total Land / Towers / Units", hint: "e.g. 17 Acre, 1275 Units, G+18" },
  { key: "dimensionsAndPrices", label: "Dimensions & Prices", hint: "e.g. 2 BHK 986 sqft 89.99L+" },
  { key: "specification", label: "Project Specification", hint: "Highlights, clubhouse, Google Maps link" },
  { key: "stage", label: "Stage / Launch Status", hint: "e.g. Pre Launch, New Launch, RTM" },
  { key: "builder", label: "Builder / Developer (Optional)", hint: "Auto-inferred from Project Name if blank" },
  { key: "city", label: "City (Optional)", hint: "Defaults to Bengaluru" },
  { key: "reraNumber", label: "RERA Number (Optional)", hint: "Auto-detected if in Possession/Specs" },
];

export function AdminBulkUploadClient({
  initialBuilders,
  initialCities,
  initialLocalities,
}: {
  initialBuilders: LookupBuilder[];
  initialCities: LookupCity[];
  initialLocalities: LookupLocality[];
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [step, setStep] = useState<Step>(1);
  const [inputMode, setInputMode] = useState<"file" | "paste">("file");
  const [fileName, setFileName] = useState("");
  const [workbook, setWorkbook] = useState<XLSX.WorkBook | null>(null);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState("");
  const [pastedText, setPastedText] = useState("");

  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({});

  const toast = useToast();
  const [analyzing, setAnalyzing] = useState(false);
  const [committing, setCommitting] = useState(false);

  const [items, setItems] = useState<EditablePreviewItem[]>([]);
  const [summary, setSummary] = useState<PreviewSummary | null>(null);
  const [builders, setBuilders] = useState<LookupBuilder[]>(initialBuilders);
  const [localities, setLocalities] = useState<LookupLocality[]>(initialLocalities);
  const [cities] = useState<LookupCity[]>(initialCities);

  const [activeFilter, setActiveFilter] = useState<"ALL" | "DUPLICATES" | "NEW" | "WARNINGS">("ALL");
  const [expandedRawRows, setExpandedRawRows] = useState<Record<number, boolean>>({});
  const [commitResult, setCommitResult] = useState<CommitResponse | null>(null);

  async function createBuilderOption(name: string): Promise<ComboboxEntityOption | null> {
    const res = await fetch("/api/builders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error("Could not create builder", data.error || "Unable to create builder.");
      return null;
    }
    const b: LookupBuilder = data.builder;
    setBuilders((prev) =>
      prev.some((x) => x.id === b.id)
        ? prev
        : [...prev, b].sort((a, z) => a.name.localeCompare(z.name))
    );
    toast.success(`Added builder "${b.name}"`);
    return b;
  }

  async function createLocalityOption(
    name: string,
    cityId: string
  ): Promise<ComboboxEntityOption | null> {
    if (!cityId) return null;
    const res = await fetch("/api/localities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, cityId }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error("Could not create locality", data.error || "Unable to create locality.");
      return null;
    }
    const loc: LookupLocality = data.locality;
    setLocalities((prev) =>
      prev.some((x) => x.id === loc.id)
        ? prev
        : [...prev, loc].sort((a, z) => a.name.localeCompare(z.name))
    );
    toast.success(`Added locality "${loc.name}"`);
    return loc;
  }

  function extractSheetRows(wb: XLSX.WorkBook, sheetName: string) {
    const ws = wb.Sheets[sheetName];
    if (!ws) return;
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: "" });
    // Find first row that looks like a non-empty header row
    const headerRowIndex = matrix.findIndex(
      (r) => Array.isArray(r) && r.filter((cell) => String(cell ?? "").trim() !== "").length >= 2
    );
    if (headerRowIndex === -1) {
      toast.error("Invalid spreadsheet", "No header row with at least 2 columns found in this sheet.");
      return;
    }

    const rawHeaderCells = (matrix[headerRowIndex] as unknown[]).map((h, i) => {
      const cleaned = String(h ?? "").trim();
      return cleaned || `Column ${i + 1}`;
    });

    // Deduplicate identical header names if any
    const seen = new Map<string, number>();
    const uniqueHeaders = rawHeaderCells.map((h) => {
      const count = seen.get(h) || 0;
      seen.set(h, count + 1);
      return count === 0 ? h : `${h} (${count + 1})`;
    });

    const parsedRows: Record<string, string>[] = [];
    for (let r = headerRowIndex + 1; r < matrix.length; r++) {
      const rowArr = matrix[r];
      if (!Array.isArray(rowArr)) continue;
      const obj: Record<string, string> = {};
      let hasAnyValue = false;
      for (let c = 0; c < uniqueHeaders.length; c++) {
        const val = String(rowArr[c] ?? "").trim();
        if (val) hasAnyValue = true;
        obj[uniqueHeaders[c]] = val;
      }
      if (hasAnyValue) parsedRows.push(obj);
    }

    if (parsedRows.length === 0) {
      toast.error("Empty sheet", "This sheet has headers, but no data rows were found.");
      return;
    }

    setHeaders(uniqueHeaders);
    setRawRows(parsedRows);
    setMapping(inferColumnMapping(uniqueHeaders));
    setStep(2);
    toast.success(`Loaded ${parsedRows.length} rows from "${sheetName}"`);
  }

  async function handleFileSelected(file: File) {
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: "array" });
      if (!wb.SheetNames.length) {
        toast.error("No sheets found", "No sheets found in the uploaded file.");
        return;
      }
      setFileName(file.name);
      setWorkbook(wb);
      setSheetNames(wb.SheetNames);
      setSelectedSheet(wb.SheetNames[0]);
      extractSheetRows(wb, wb.SheetNames[0]);
    } catch {
      toast.error("Read error", "Please upload a valid .xlsx, .xls, or .csv file.");
    }
  }

  function handlePasteContinue() {
    if (!pastedText.trim()) {
      toast.warning("Nothing pasted", "Please paste tab-separated or CSV data from Excel or Google Sheets.");
      return;
    }
    try {
      const wb = XLSX.read(pastedText, { type: "string" });
      const firstSheet = wb.SheetNames[0];
      if (!firstSheet) {
        toast.error("Parse error", "Could not parse the pasted table.");
        return;
      }
      setFileName("pasted-spreadsheet-data");
      setWorkbook(wb);
      setSheetNames(wb.SheetNames);
      setSelectedSheet(firstSheet);
      extractSheetRows(wb, firstSheet);
    } catch {
      toast.error("Parse error", "Failed to parse pasted spreadsheet content.");
    }
  }

  function handleDownloadTemplate() {
    const sampleData = [
      {
        "Project Name": "Provident Botanico",
        Type: "Apartment",
        Location: "East - Soukya Road, Whitefield",
        "Possession dates": "DEC 2027\n\nRERA -2028",
        "Total Land": "17 Acre\nFloors- G+18 ,\nUnits- 1275 / 09 Towers",
        "Dimensions & PRICES":
          "2Bhk Comfort-986Sqft 89.99L +\n2Bhk Grand-1059Sqft 1.02cr +\n3Bhk Comfort-1334Sqft 1.20Cr+",
        "Project specification":
          "1. Soukya Road, Whitefield\n2. Club House- 20,000 Sft\n3. Amenities - 40+\n4. Open Space - More than 70%",
        STAGE: "New Launch",
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Projects");
    XLSX.writeFile(wb, "Moksha_Realty_Bulk_Upload_Template.xlsx");
  }

  async function handleAnalyzeSheet() {
    if (!mapping.title) {
      toast.warning("Missing column mapping", "Please map a column to Project Name.");
      return;
    }
    setAnalyzing(true);
    try {
      const res = await fetch("/api/projects/bulk-upload/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: rawRows, mapping }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Analysis failed", data.error || "Failed to analyze spreadsheet.");
        return;
      }

      const previewRows = data.rows as PreviewRowResult[];
      setBuilders(data.lookups.builders);
      setLocalities(data.lookups.localities);
      setSummary(data.summary);

      setItems(
        previewRows.map((r) => ({
          rowIndex: r.candidate.rowIndex,
          action: r.recommendedAction,
          targetProjectId: r.duplicate?.existingProject?.id,
          publishStatus: r.candidate.isSoldOut ? "DRAFT" : "PUBLISHED",
          candidate: r.candidate,
          duplicate: r.duplicate,
        }))
      );
      setActiveFilter("ALL");
      setStep(3);
      toast.success(`Analyzed ${previewRows.length} rows`);
    } catch {
      toast.error("Network error", "Failed while analyzing spreadsheet.");
    } finally {
      setAnalyzing(false);
    }
  }

  function updateItem(rowIndex: number, updater: (prev: EditablePreviewItem) => EditablePreviewItem) {
    setItems((prev) => prev.map((it) => (it.rowIndex === rowIndex ? updater(it) : it)));
  }

  function updateCandidateField<K extends keyof ParsedProjectCandidate>(
    rowIndex: number,
    key: K,
    value: ParsedProjectCandidate[K]
  ) {
    updateItem(rowIndex, (it) => ({
      ...it,
      candidate: { ...it.candidate, [key]: value },
    }));
  }

  function applyBulkDuplicateResolution(mode: "SKIP_ALL" | "UPDATE_MATCHED") {
    setItems((prev) =>
      prev.map((it) => {
        if (!it.duplicate) return it;
        if (mode === "SKIP_ALL") {
          return { ...it, action: "SKIP" };
        }
        if (mode === "UPDATE_MATCHED" && it.duplicate.existingProject) {
          return {
            ...it,
            action: "UPDATE",
            targetProjectId: it.duplicate.existingProject.id,
          };
        }
        return { ...it, action: "SKIP" };
      })
    );
  }

  function applyBulkPublishStatus(status: PublishStatus) {
    setItems((prev) =>
      prev.map((it) => ({
        ...it,
        publishStatus: it.candidate.isSoldOut && status === "PUBLISHED" ? "DRAFT" : status,
      }))
    );
  }

  async function handleCommitImport() {
    setCommitting(true);
    try {
      const res = await fetch("/api/projects/bulk-upload/commit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: fileName || "spreadsheet-upload",
          items: items.map((it) => ({
            action: it.action,
            targetProjectId: it.targetProjectId,
            publishStatus: it.publishStatus,
            candidate: it.candidate,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Import failed", data.error || "Failed to import projects.");
        return;
      }
      const result = data as CommitResponse;
      setCommitResult(result);
      setStep(4);
      toast.success(
        "Import completed",
        `${result.created.length} created · ${result.updated.length} updated`
      );
    } catch {
      toast.error("Network error", "Failed while committing import.");
    } finally {
      setCommitting(false);
    }
  }

  const counts = useMemo(() => {
    let create = 0;
    let update = 0;
    let skip = 0;
    let duplicates = 0;
    let warnings = 0;
    for (const it of items) {
      if (it.action === "CREATE") create++;
      else if (it.action === "UPDATE") update++;
      else skip++;
      if (it.duplicate) duplicates++;
      if (it.candidate.warnings.length > 0) warnings++;
    }
    return { create, update, skip, duplicates, warnings };
  }, [items]);

  const filteredItems = useMemo(() => {
    if (activeFilter === "DUPLICATES") return items.filter((it) => Boolean(it.duplicate));
    if (activeFilter === "NEW") return items.filter((it) => !it.duplicate);
    if (activeFilter === "WARNINGS") return items.filter((it) => it.candidate.warnings.length > 0);
    return items;
  }, [items, activeFilter]);

  function resetAll() {
    setStep(1);
    setFileName("");
    setWorkbook(null);
    setSheetNames([]);
    setSelectedSheet("");
    setHeaders([]);
    setRawRows([]);
    setMapping({});
    setItems([]);
    setSummary(null);
    setCommitResult(null);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#8A6D3B] font-semibold uppercase tracking-widest">
            <Link href="/app/admin/projects" className="hover:underline">
              Projects CMS
            </Link>
            <span>/</span>
            <span>Bulk Excel Upload</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#141418] mt-1">
            Smart Spreadsheet Bulk Import
          </h1>
          <p className="text-sm text-[#5D5850] mt-1">
            Upload developer inventory sheets (.xlsx, .xls, .csv) — automatically parses BHK configs, pricing ranges, specs &amp; detects duplicates.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadTemplate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#D8CFC0] bg-white text-xs font-semibold text-[#141418] hover:border-[#C8A46B]"
        >
          <Download className="w-4 h-4 text-[#8A6D3B]" />
          Download Sample .xlsx
        </button>
      </div>

      {/* Step Progress Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { num: 1, label: "1. Upload Sheet" },
          { num: 2, label: "2. Map Columns" },
          { num: 3, label: "3. Review & Duplicates" },
          { num: 4, label: "4. Import Report" },
        ].map((s) => {
          const active = step === s.num;
          const done = step > s.num;
          return (
            <div
              key={s.num}
              className={`px-4 py-3 rounded-2xl border text-xs font-semibold flex items-center gap-2 transition ${
                active
                  ? "bg-[#121216] text-[#FAF8F5] border-[#121216]"
                  : done
                  ? "bg-emerald-50 text-emerald-900 border-emerald-200"
                  : "bg-white text-[#6E685F] border-[#E6DFD3]"
              }`}
            >
              {done ? <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" /> : null}
              <span>{s.label}</span>
            </div>
          );
        })}
      </div>

      {/* STEP 1: UPLOAD OR PASTE */}
      {step === 1 && (
        <div className="bg-white border border-[#E6DFD3] rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setInputMode("file")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold border transition ${
                inputMode === "file"
                  ? "bg-[#121216] text-white border-[#121216]"
                  : "bg-[#FAF8F5] text-[#5D5850] border-[#E6DFD3]"
              }`}
            >
              <FileSpreadsheet className="w-4 h-4 text-[#C8A46B]" />
              Upload File
            </button>
            <button
              type="button"
              onClick={() => setInputMode("paste")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold border transition ${
                inputMode === "paste"
                  ? "bg-[#121216] text-white border-[#121216]"
                  : "bg-[#FAF8F5] text-[#5D5850] border-[#E6DFD3]"
              }`}
            >
              <ClipboardPaste className="w-4 h-4 text-[#C8A46B]" />
              Paste Table
            </button>
          </div>

          {inputMode === "file" ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (file) void handleFileSelected(file);
              }}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-[#D8CFC0] hover:border-[#C8A46B] rounded-3xl p-10 sm:p-14 text-center cursor-pointer bg-[#FAF8F5]/70 transition space-y-4"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.xlsm,.csv,.tsv,.ods"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleFileSelected(f);
                }}
              />
              <div className="w-14 h-14 rounded-2xl bg-[#121216] text-[#C8A46B] flex items-center justify-center mx-auto">
                <Upload className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="font-display text-2xl font-semibold text-[#141418]">
                  Drop your Excel or CSV sheet here
                </p>
                <p className="text-xs sm:text-sm text-[#5D5850] max-w-lg mx-auto">
                  Supports <span className="font-semibold">.xlsx, .xls, .csv, .tsv</span> — handles multi-line cells, messy headers like <span className="font-mono text-xs">Projet Name</span>, L/Cr pricing ranges, and Google Maps links.
                </p>
              </div>
              <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#121216] text-[#FAF8F5] text-xs font-semibold">
                Browse Files
              </span>
            </div>
          ) : (
            <div className="space-y-4">
              <label className="block text-xs font-semibold text-[#5D5850]">
                Copy rows (including the header row) from Excel or Google Sheets and paste below:
              </label>
              <textarea
                rows={10}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder={"Projet Name\tType\tLocation\tPossession dates\tTotal Land\tDimensions & PRICES\tProject specification\tSTAGE\nProvident Botanico\tApartment\tEast - Soukya Road, Whitefield.\tDEC 2027\t17 Acre..."}
                className="w-full p-4 rounded-2xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs font-mono focus:outline-none focus:border-[#C8A46B]"
              />
              <button
                type="button"
                onClick={handlePasteContinue}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#121216] text-white text-xs font-semibold hover:bg-[#26262E]"
              >
                Parse Pasted Table
                <ArrowRight className="w-4 h-4 text-[#C8A46B]" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* STEP 2: COLUMN MAPPING */}
      {step === 2 && (
        <div className="bg-white border border-[#E6DFD3] rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFE9DF] pb-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#141418]">
                Verify Column Mapping
              </h2>
              <p className="text-xs text-[#5D5850]">
                Loaded <strong className="text-[#141418]">{rawRows.length} rows</strong> from{" "}
                <span className="font-mono">{fileName}</span>. Auto-matched columns are pre-selected below.
              </p>
            </div>

            {sheetNames.length > 1 && workbook && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#5D5850]">Worksheet:</span>
                <select
                  value={selectedSheet}
                  onChange={(e) => {
                    const next = e.target.value;
                    setSelectedSheet(next);
                    extractSheetRows(workbook, next);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs font-semibold"
                >
                  {sheetNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {MAPPABLE_FIELDS.map((field) => {
              const current = mapping[field.key] || "";
              const sampleVal = current ? rawRows[0]?.[current] : "";
              return (
                <div
                  key={field.key}
                  className="p-4 rounded-2xl border border-[#E6DFD3] bg-[#FAF8F5] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-[#141418]">
                      {field.label} {field.required && <span className="text-rose-600">*</span>}
                    </label>
                    {current && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                        Mapped
                      </span>
                    )}
                  </div>
                  <select
                    value={current}
                    onChange={(e) =>
                      setMapping((prev) => ({
                        ...prev,
                        [field.key]: e.target.value || undefined,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-white text-xs font-medium"
                  >
                    <option value="">— Not Mapped —</option>
                    {headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-[#6E685F] truncate">
                    {sampleVal ? `Row 1 sample: ${sampleVal}` : field.hint}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#EFE9DF]">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#D8CFC0] text-xs font-semibold"
            >
              <ArrowLeft className="w-4 h-4" />
              Choose Different Sheet
            </button>

            <button
              type="button"
              disabled={analyzing || !mapping.title}
              onClick={handleAnalyzeSheet}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#121216] text-white text-xs font-semibold hover:bg-[#26262E] disabled:opacity-50"
            >
              {analyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-[#C8A46B]" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-[#C8A46B]" />
                  Analyze Sheet
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: PREVIEW, EDIT & SMART DUPLICATE RESOLUTION */}
      {step === 3 && summary && (
        <div className="space-y-5">
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4">
              <span className="text-[11px] text-[#6E685F] font-medium">Parsed Rows</span>
              <p className="font-display text-3xl font-semibold text-[#141418]">
                {summary.totalRows}
              </p>
            </div>
            <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4">
              <span className="text-[11px] text-[#6E685F] font-medium">Brand New Projects</span>
              <p className="font-display text-3xl font-semibold text-[#141418]">
                {summary.newCount}
              </p>
            </div>
            <div
              className={`rounded-2xl p-4 border ${
                counts.duplicates > 0
                  ? "bg-amber-50 border-amber-300"
                  : "bg-white border-[#E6DFD3]"
              }`}
            >
              <span className="text-[11px] text-amber-900 font-medium">Duplicates Flagged</span>
              <p className="font-display text-3xl font-semibold text-amber-900">
                {counts.duplicates}
              </p>
            </div>
            <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4">
              <span className="text-[11px] text-[#6E685F] font-medium">Sold Out / Warnings</span>
              <p className="font-display text-3xl font-semibold text-[#141418]">
                {counts.warnings}
              </p>
            </div>
            <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4">
              <span className="text-[11px] text-[#6E685F] font-medium">Ready to Import</span>
              <p className="font-display text-3xl font-semibold text-[#8A6D3B]">
                {counts.create + counts.update}
              </p>
            </div>
          </div>

          {/* Smart Duplicate Alert Summary Banner */}
          {counts.duplicates > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <CopyCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-amber-950 space-y-1">
                  <p className="font-semibold">
                    Smart Duplicate Protection triggered for {counts.duplicates} row
                    {counts.duplicates === 1 ? "" : "s"}!
                  </p>
                  <p className="text-xs text-amber-900">
                    Found{" "}
                    <strong>{summary.exactDbDuplicates} exact</strong> &amp;{" "}
                    <strong>{summary.similarDbDuplicates} similar</strong> match(es) already in your
                    database, plus{" "}
                    <strong>{summary.inSheetDuplicates} in-sheet</strong> duplicate(s). By default,
                    duplicates are set to <strong>Skip</strong> so nothing gets overwritten accidentally.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => applyBulkDuplicateResolution("SKIP_ALL")}
                  className="px-3.5 py-2 rounded-full bg-white border border-amber-300 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                >
                  Skip All Duplicates
                </button>
                {summary.exactDbDuplicates + summary.similarDbDuplicates > 0 && (
                  <button
                    type="button"
                    onClick={() => applyBulkDuplicateResolution("UPDATE_MATCHED")}
                    className="px-3.5 py-2 rounded-full bg-amber-900 text-white text-xs font-semibold hover:bg-amber-800"
                  >
                    Update Matched DB Projects
                  </button>
                )}
              </div>
            </div>
          )}

          {/* New Builders Notice */}
          {summary.newBuildersToCreate.length > 0 && (
            <div className="bg-white border border-[#E6DFD3] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-[#5D5850]">
                <Building2 className="w-4 h-4 text-[#8A6D3B] shrink-0" />
                <span>
                  New developers detected (will be created automatically if not reassigned):{" "}
                  <strong className="text-[#141418]">
                    {summary.newBuildersToCreate.join(", ")}
                  </strong>
                </span>
              </div>
            </div>
          )}

          {/* Filter & Batch Publish Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E6DFD3] rounded-2xl p-3 sm:p-4">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { key: "ALL", label: `All Rows (${items.length})` },
                  { key: "DUPLICATES", label: `Duplicates (${counts.duplicates})` },
                  { key: "NEW", label: `New (${items.length - counts.duplicates})` },
                  { key: "WARNINGS", label: `Warnings (${counts.warnings})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveFilter(tab.key)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                    activeFilter === tab.key
                      ? "bg-[#121216] text-white"
                      : "bg-[#FAF8F5] text-[#5D5850] hover:bg-[#EFE9DF]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#6E685F] font-medium">Set all active rows to:</span>
              <button
                type="button"
                onClick={() => applyBulkPublishStatus("PUBLISHED")}
                className="px-3 py-1.5 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-900 font-semibold hover:bg-emerald-100"
              >
                Publish Live
              </button>
              <button
                type="button"
                onClick={() => applyBulkPublishStatus("DRAFT")}
                className="px-3 py-1.5 rounded-full border border-[#D8CFC0] bg-[#FAF8F5] text-[#141418] font-semibold hover:bg-[#EFE9DF]"
              >
                Save as Draft
              </button>
            </div>
          </div>

          {/* Row Review Cards */}
          <div className="space-y-4">
            {filteredItems.map((item) => {
              const { candidate, duplicate, action, publishStatus, rowIndex } = item;
              const isSkipped = action === "SKIP";
              const isRawOpen = Boolean(expandedRawRows[rowIndex]);

              return (
                <div
                  key={rowIndex}
                  className={`rounded-3xl border p-5 space-y-4 transition ${
                    isSkipped
                      ? "bg-stone-100/70 border-stone-300 opacity-75"
                      : duplicate
                      ? "bg-white border-amber-300 shadow-sm"
                      : "bg-white border-[#E6DFD3] shadow-sm"
                  }`}
                >
                  {/* Card Top Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-[#121216] text-white text-[11px] font-mono font-semibold">
                        Row #{rowIndex}
                      </span>

                      {duplicate ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-950 border border-amber-300 text-[11px] font-semibold">
                          <CopyCheck className="w-3.5 h-3.5" />
                          {duplicate.kind === "EXACT_DB" && "Exact Match in DB (100%)"}
                          {duplicate.kind === "SIMILAR_DB" &&
                            `Similar Project in DB (${duplicate.confidence}%)`}
                          {duplicate.kind === "IN_SHEET_EXACT" && "Duplicate Row in Sheet (100%)"}
                          {duplicate.kind === "IN_SHEET_SIMILAR" &&
                            `Similar Row in Sheet (${duplicate.confidence}%)`}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 text-[11px] font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          New Project
                        </span>
                      )}

                      {candidate.isSoldOut && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100 text-rose-900 text-[11px] font-semibold">
                          <Ban className="w-3 h-3" />
                          SOLD OUT in Sheet
                        </span>
                      )}
                    </div>

                    {/* Row Action Selector */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateItem(rowIndex, (p) => ({ ...p, action: "SKIP" }))}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                          action === "SKIP"
                            ? "bg-stone-800 text-white border-stone-800"
                            : "bg-white text-[#5D5850] border-[#E2DAD0]"
                        }`}
                      >
                        Skip
                      </button>

                      {duplicate?.existingProject && (
                        <button
                          type="button"
                          onClick={() =>
                            updateItem(rowIndex, (p) => ({
                              ...p,
                              action: "UPDATE",
                              targetProjectId: duplicate.existingProject!.id,
                            }))
                          }
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                            action === "UPDATE"
                              ? "bg-amber-700 text-white border-amber-700"
                              : "bg-white text-amber-900 border-amber-300 hover:bg-amber-50"
                          }`}
                        >
                          Update Existing
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => updateItem(rowIndex, (p) => ({ ...p, action: "CREATE" }))}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                          action === "CREATE"
                            ? "bg-emerald-800 text-white border-emerald-800"
                            : "bg-white text-emerald-900 border-emerald-300 hover:bg-emerald-50"
                        }`}
                      >
                        {duplicate ? "Import as New" : "Create Project"}
                      </button>
                    </div>
                  </div>

                  {/* Smart Duplicate Side-by-Side Comparison */}
                  {duplicate && (
                    <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-4 space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold text-amber-950">
                          Why flagged: {duplicate.reasons.join(" · ")}
                        </p>
                        {duplicate.existingProject && (
                          <Link
                            href={`/projects/${duplicate.existingProject.slug}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 text-amber-900 font-semibold hover:underline"
                          >
                            View Existing Project
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        )}
                      </div>

                      {duplicate.existingProject && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                          <div className="bg-white/90 rounded-xl p-3 border border-amber-200/80 space-y-1">
                            <span className="text-[10px] uppercase tracking-wider font-semibold text-[#6E685F]">
                              Existing in Database ({duplicate.existingProject.publishStatus})
                            </span>
                            <p className="font-semibold text-[#141418]">
                              {duplicate.existingProject.title}
                            </p>
                            <p className="text-[#5D5850]">
                              {duplicate.existingProject.builderName} ·{" "}
                              {duplicate.existingProject.localityName} ·{" "}
                              {duplicate.existingProject.priceDisplay}
                            </p>
                            <p className="text-[#6E685F]">
                              {duplicate.existingProject.configurations} · Possession:{" "}
                              {duplicate.existingProject.possessionDate || "TBA"}
                            </p>
                          </div>

                          <div className="bg-white/90 rounded-xl p-3 border border-amber-200/80 space-y-1">
                            <span className="text-[10px] uppercase tracking-wider font-semibold text-[#8A6D3B]">
                              Changes Detected in Uploaded Sheet
                            </span>
                            {duplicate.fieldDiffs.length === 0 ? (
                              <p className="text-[#5D5850]">
                                Core fields (price, possession, configurations) match the existing record.
                              </p>
                            ) : (
                              <ul className="space-y-1">
                                {duplicate.fieldDiffs.map((diff) => (
                                  <li key={diff.field} className="text-[11px]">
                                    <span className="font-semibold text-[#141418]">{diff.field}:</span>{" "}
                                    <span className="line-through text-[#8A8377]">
                                      {diff.existingValue}
                                    </span>{" "}
                                    <span className="text-emerald-800 font-semibold">
                                      → {diff.incomingValue}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Warnings */}
                  {candidate.warnings.length > 0 && !isSkipped && (
                    <div className="flex flex-wrap gap-2">
                      {candidate.warnings.map((w, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px]"
                        >
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          {w}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Editable Parsed Fields */}
                  {!isSkipped && (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div>
                          <label className="block text-[11px] font-medium text-[#6E685F] mb-1">
                            Project Title
                          </label>
                          <input
                            value={candidate.title}
                            onChange={(e) =>
                              updateCandidateField(rowIndex, "title", e.target.value)
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs font-semibold text-[#141418]"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-medium text-[#6E685F] mb-1">
                            Builder ({candidate.builderMatchedExisting ? "Matched" : `Auto: ${candidate.builderName}`})
                          </label>
                          <SmartEntityCombobox
                            size="sm"
                            entityLabel="Builder"
                            options={builders}
                            selectedId={candidate.builderId}
                            placeholder={
                              candidate.builderId
                                ? "Search or add builder..."
                                : `Auto-create "${candidate.builderName}" or search...`
                            }
                            onSelect={(opt) =>
                              updateItem(rowIndex, (p) => ({
                                ...p,
                                candidate: {
                                  ...p.candidate,
                                  builderId: opt.id,
                                  builderName: opt.name,
                                  builderMatchedExisting: true,
                                },
                              }))
                            }
                            onCreateNew={createBuilderOption}
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-medium text-[#6E685F] mb-1">
                            Locality
                          </label>
                          <SmartEntityCombobox
                            size="sm"
                            entityLabel="Locality"
                            options={localities.filter(
                              (l) => !candidate.cityId || l.cityId === candidate.cityId
                            )}
                            selectedId={candidate.localityId || null}
                            placeholder="Type locality (e.g. Hebbal)..."
                            onSelect={(opt) => {
                              const loc = localities.find((l) => l.id === opt.id);
                              const city = cities.find((c) => c.id === (loc?.cityId || candidate.cityId));
                              updateItem(rowIndex, (p) => ({
                                ...p,
                                candidate: {
                                  ...p.candidate,
                                  localityId: opt.id,
                                  localityName: opt.name,
                                  cityId: loc?.cityId || p.candidate.cityId,
                                  cityName: city?.name || p.candidate.cityName,
                                  localityInferred: false,
                                },
                              }));
                            }}
                            onCreateNew={(name) =>
                              createLocalityOption(name, candidate.cityId || cities[0]?.id || "")
                            }
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-medium text-[#6E685F] mb-1">
                            Publish Status
                          </label>
                          <select
                            value={publishStatus}
                            onChange={(e) =>
                              updateItem(rowIndex, (p) => ({
                                ...p,
                                publishStatus: e.target.value as PublishStatus,
                              }))
                            }
                            className="w-full px-2.5 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs font-semibold"
                          >
                            <option value="PUBLISHED">Published (Live)</option>
                            <option value="DRAFT">Draft (Review First)</option>
                            <option value="ARCHIVED">Archived</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-medium text-[#6E685F] mb-1">
                            Category &amp; Stage
                          </label>
                          <div className="grid grid-cols-2 gap-1.5">
                            <select
                              value={candidate.category}
                              onChange={(e) =>
                                updateCandidateField(
                                  rowIndex,
                                  "category",
                                  e.target.value as ParsedProjectCandidate["category"]
                                )
                              }
                              className="px-2 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-[11px]"
                            >
                              <option value="APARTMENT">Apartment</option>
                              <option value="VILLA">Villa</option>
                              <option value="PLOT">Plot</option>
                              <option value="TOWNSHIP">Township</option>
                              <option value="COMMERCIAL">Commercial</option>
                              <option value="INDEPENDENT_HOUSE">Indep. House</option>
                            </select>
                            <select
                              value={candidate.status}
                              onChange={(e) =>
                                updateCandidateField(
                                  rowIndex,
                                  "status",
                                  e.target.value as ParsedProjectCandidate["status"]
                                )
                              }
                              className="px-2 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-[11px]"
                            >
                              <option value="PRE_LAUNCH">Pre-Launch</option>
                              <option value="NEW_LAUNCH">New Launch</option>
                              <option value="UNDER_CONSTRUCTION">Under Const.</option>
                              <option value="READY_TO_MOVE">Ready to Move</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-medium text-[#6E685F] mb-1">
                            Price Display
                          </label>
                          <input
                            value={candidate.priceDisplay}
                            onChange={(e) =>
                              updateCandidateField(rowIndex, "priceDisplay", e.target.value)
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs font-medium"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-medium text-[#6E685F] mb-1">
                            Configurations
                          </label>
                          <input
                            value={candidate.configurations}
                            onChange={(e) =>
                              updateCandidateField(rowIndex, "configurations", e.target.value)
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-medium text-[#6E685F] mb-1">
                            Possession Date
                          </label>
                          <input
                            value={candidate.possessionDate || ""}
                            onChange={(e) =>
                              updateCandidateField(
                                rowIndex,
                                "possessionDate",
                                e.target.value || null
                              )
                            }
                            placeholder="TBA"
                            className="w-full px-3 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs"
                          />
                        </div>
                      </div>

                      {/* Extracted Intelligence Bar */}
                      <div className="pt-2 border-t border-[#F0EAE0] space-y-2 text-xs">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#5D5850]">
                          <span>
                            <strong className="text-[#141418]">Address:</strong> {candidate.address}
                          </span>
                          {candidate.totalLandArea && (
                            <span>
                              <strong className="text-[#141418]">Land:</strong>{" "}
                              {candidate.totalLandArea}
                            </span>
                          )}
                          {candidate.towersCount && (
                            <span>
                              <strong className="text-[#141418]">Towers:</strong>{" "}
                              {candidate.towersCount}
                            </span>
                          )}
                          {candidate.unitsCount && (
                            <span>
                              <strong className="text-[#141418]">Units:</strong>{" "}
                              {candidate.unitsCount}
                            </span>
                          )}
                          {candidate.areaMinSqft && candidate.areaMaxSqft && (
                            <span>
                              <strong className="text-[#141418]">Sq.ft:</strong>{" "}
                              {candidate.areaMinSqft.toLocaleString("en-IN")} –{" "}
                              {candidate.areaMaxSqft.toLocaleString("en-IN")}
                            </span>
                          )}
                          {candidate.mapUrl && (
                            <a
                              href={candidate.mapUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#8A6D3B] font-semibold hover:underline inline-flex items-center gap-1"
                            >
                              Maps Pin
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>

                        {candidate.floorPlans.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8A6D3B] mr-1">
                              <Layers className="w-3.5 h-3.5" />
                              Extracted Configurations:
                            </span>
                            {candidate.floorPlans.map((fp, idx) => (
                              <span
                                key={idx}
                                className="px-2.5 py-1 rounded-lg bg-[#FAF8F5] border border-[#E6DFD3] text-[11px] text-[#141418]"
                              >
                                <strong>{fp.title}</strong> · {fp.areaSqft} · {fp.priceNote}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Upload Project / Plot Images During Bulk Upload */}
                      <div className="pt-3 border-t border-[#F0EAE0]">
                        <ImageUploadManager
                          compact
                          images={candidate.images || []}
                          onChange={(nextImages) =>
                            updateCandidateField(rowIndex, "images", nextImages)
                          }
                          label="Upload Project / Plot Images (Optional)"
                        />
                      </div>
                    </>
                  )}

                  {/* Raw Excel Row Toggle */}
                  <div>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedRawRows((prev) => ({ ...prev, [rowIndex]: !prev[rowIndex] }))
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6E685F] hover:text-[#141418]"
                    >
                      {isRawOpen ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                      {isRawOpen ? "Hide Original Excel Cells" : "View Original Excel Cells"}
                    </button>

                    {isRawOpen && (
                      <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 p-3 rounded-2xl bg-[#FAF8F5] border border-[#E6DFD3] text-[11px]">
                        {Object.entries(candidate.rawRow).map(([k, v]) => (
                          <div key={k} className="space-y-0.5">
                            <span className="font-semibold text-[#8A6D3B] block">{k}</span>
                            <pre className="whitespace-pre-wrap font-sans text-[#4A453E]">
                              {v || "—"}
                            </pre>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sticky Commit Footer */}
          <div className="sticky bottom-4 z-20 bg-[#121216] text-[#FAF8F5] rounded-2xl p-4 sm:px-6 flex flex-wrap items-center justify-between gap-4 shadow-xl border border-[#2C2C35]">
            <div className="text-xs sm:text-sm space-y-0.5">
              <p className="font-semibold">
                Import Plan:{" "}
                <span className="text-emerald-300">{counts.create} to Create</span> ·{" "}
                <span className="text-amber-300">{counts.update} to Update</span> ·{" "}
                <span className="text-stone-400">{counts.skip} Skipped</span>
              </p>
              <p className="text-[11px] text-[#CFC9BE]">
                Review all rows above before confirming import.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2.5 rounded-full border border-[#3A3A44] text-xs font-semibold hover:border-[#C8A46B]"
              >
                Back to Mapping
              </button>
              <button
                type="button"
                disabled={committing || counts.create + counts.update === 0}
                onClick={handleCommitImport}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#C8A46B] text-[#121216] text-xs font-bold hover:bg-[#D9B882] disabled:opacity-50"
              >
                {committing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Importing to Database...
                  </>
                ) : (
                  <>
                    Import ({counts.create + counts.update})
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 4: COMMIT REPORT */}
      {step === 4 && commitResult && (
        <div className="bg-white border border-[#E6DFD3] rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#141418]">
                Bulk Import Completed
              </h2>
              <p className="text-sm text-[#5D5850]">
                Created <strong>{commitResult.created.length}</strong> project(s), updated{" "}
                <strong>{commitResult.updated.length}</strong> project(s), and skipped{" "}
                <strong>{commitResult.skippedCount}</strong> row(s).
              </p>
            </div>
          </div>

          {commitResult.createdBuilders.length > 0 && (
            <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E6DFD3] text-xs text-[#4A453E]">
              <strong>New Builders Added:</strong>{" "}
              {commitResult.createdBuilders.map((b) => b.name).join(", ")}
            </div>
          )}

          {commitResult.errors.length > 0 && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-1">
              <p className="font-semibold">Some rows encountered errors:</p>
              {commitResult.errors.map((e, i) => (
                <p key={i}>
                  Row #{e.rowIndex} ({e.title}): {e.error}
                </p>
              ))}
            </div>
          )}

          {(commitResult.created.length > 0 || commitResult.updated.length > 0) && (
            <div className="space-y-2">
              <h3 className="text-xs uppercase tracking-wider font-semibold text-[#6E685F]">
                Imported &amp; Updated Projects
              </h3>
              <div className="divide-y divide-[#EFE9DF] border border-[#E6DFD3] rounded-2xl overflow-hidden">
                {[
                  ...commitResult.created.map((p) => ({ ...p, op: "Created" })),
                  ...commitResult.updated.map((p) => ({ ...p, op: "Updated" })),
                ].map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 flex items-center justify-between gap-3 text-xs bg-white"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          p.op === "Created"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {p.op}
                      </span>
                      <span className="font-semibold text-sm text-[#141418]">{p.title}</span>
                      <span className="text-[11px] text-[#6E685F]">({p.publishStatus})</span>
                    </div>
                    {p.publishStatus === "PUBLISHED" && (
                      <Link
                        href={`/projects/${p.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-[#8A6D3B] font-semibold hover:underline"
                      >
                        View Live Page
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/app/admin/projects"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#121216] text-white text-xs font-semibold hover:bg-[#26262E]"
            >
              Open Projects CMS
              <ArrowRight className="w-4 h-4 text-[#C8A46B]" />
            </Link>
            <button
              type="button"
              onClick={resetAll}
              className="px-5 py-3 rounded-full border border-[#D8CFC0] text-xs font-semibold hover:border-[#C8A46B]"
            >
              Upload Another Sheet
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
