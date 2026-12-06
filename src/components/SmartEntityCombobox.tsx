"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Plus, Sparkles } from "lucide-react";
import { useDialog } from "./DialogProvider";

export interface ComboboxEntityOption {
  id: string;
  name: string;
}

function normalize(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

function computeSimilarity(query: string, target: string): number {
  const q = normalize(query);
  const t = normalize(target);
  if (!q || !t) return 0;
  if (q === t) return 1;
  if (t.startsWith(q)) return 0.94;
  if (t.includes(q)) return 0.86;
  const maxLen = Math.max(q.length, t.length);
  const levSim = 1 - levenshtein(q, t) / maxLen;
  return levSim;
}

export function SmartEntityCombobox({
  entityLabel,
  options,
  selectedId,
  placeholder,
  onSelect,
  onCreateNew,
  size = "md",
}: {
  entityLabel: "Locality" | "Builder";
  options: ComboboxEntityOption[];
  selectedId: string | null;
  placeholder?: string;
  onSelect: (option: ComboboxEntityOption) => void;
  onCreateNew: (name: string) => Promise<ComboboxEntityOption | null>;
  size?: "sm" | "md";
}) {
  const dialog = useDialog();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selectedOption = useMemo(
    () => options.find((o) => o.id === selectedId) || null,
    [options, selectedId]
  );

  const [query, setQuery] = useState(selectedOption?.name || "");
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const displayValue = open ? query : selectedOption?.name || "";

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const trimmed = query.trim();
  const isQuerySameAsSelected =
    selectedOption && normalize(trimmed) === normalize(selectedOption.name);

  const rankedMatches = useMemo(() => {
    if (!trimmed || isQuerySameAsSelected) {
      return options.map((o) => ({ option: o, score: 1, isFuzzy: false }));
    }

    return options
      .map((option) => {
        const score = computeSimilarity(trimmed, option.name);
        const normQ = normalize(trimmed);
        const normT = normalize(option.name);
        const isDirectSubstring = normT.includes(normQ);
        return {
          option,
          score,
          isFuzzy: !isDirectSubstring && score >= 0.55,
        };
      })
      .filter((item) => item.score >= 0.55)
      .sort((a, b) => b.score - a.score);
  }, [options, trimmed, isQuerySameAsSelected]);

  const exactMatch = useMemo(
    () => options.find((o) => normalize(o.name) === normalize(trimmed)) || null,
    [options, trimmed]
  );

  const closestFuzzyMatch = useMemo(() => {
    if (!trimmed || exactMatch) return null;
    const candidate = rankedMatches[0];
    if (!candidate) return null;
    // Close match for typo detection (e.g. "hebal" vs "Hebbal")
    const lev = 1 - levenshtein(normalize(trimmed), normalize(candidate.option.name)) /
      Math.max(normalize(trimmed).length, normalize(candidate.option.name).length);
    if (lev >= 0.6 || candidate.score >= 0.72) {
      return {
        option: candidate.option,
        pct: Math.round(Math.max(lev, candidate.score) * 100),
      };
    }
    return null;
  }, [trimmed, exactMatch, rankedMatches]);

  async function handleRequestCreate() {
    if (!trimmed || creating) return;

    if (exactMatch) {
      onSelect(exactMatch);
      setQuery(exactMatch.name);
      setOpen(false);
      return;
    }

    if (closestFuzzyMatch) {
      const confirmed = await dialog.confirm({
        title: `Similar ${entityLabel} Found`,
        message: `"${trimmed}" looks similar to existing ${entityLabel.toLowerCase()} "${closestFuzzyMatch.option.name}".`,
        note: `Choose "Use ${closestFuzzyMatch.option.name}" if this was a typo, or "Create ${trimmed}" if this is genuinely a new ${entityLabel.toLowerCase()}.`,
        confirmLabel: `Create "${trimmed}"`,
        cancelLabel: `Use "${closestFuzzyMatch.option.name}"`,
        tone: "warning",
      });
      if (!confirmed) {
        onSelect(closestFuzzyMatch.option);
        setQuery(closestFuzzyMatch.option.name);
        setOpen(false);
        return;
      }
    } else {
      const confirmed = await dialog.confirm({
        title: `Add New ${entityLabel}?`,
        message: `Create "${trimmed}" as a new ${entityLabel.toLowerCase()} in the database?`,
        confirmLabel: `Create "${trimmed}"`,
        cancelLabel: "Cancel",
        tone: "default",
      });
      if (!confirmed) {
        return;
      }
    }

    setCreating(true);
    try {
      const created = await onCreateNew(trimmed);
      if (created) {
        onSelect(created);
        setQuery(created.name);
        setOpen(false);
      }
    } finally {
      setCreating(false);
    }
  }

  const inputClass =
    size === "sm"
      ? "w-full pl-3 pr-8 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs focus:outline-none focus:border-[#C8A46B]"
      : "w-full pl-3 pr-8 py-2 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#C8A46B]";

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          type="text"
          value={displayValue}
          placeholder={placeholder || `Search or add ${entityLabel.toLowerCase()}...`}
          onFocus={() => {
            setQuery(selectedOption?.name || "");
            setOpen(true);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setOpen(false);
            } else if (e.key === "Enter" && open) {
              e.preventDefault();
              if (exactMatch) {
                onSelect(exactMatch);
                setQuery(exactMatch.name);
                setOpen(false);
              } else if (rankedMatches.length === 1 && !closestFuzzyMatch) {
                onSelect(rankedMatches[0].option);
                setQuery(rankedMatches[0].option.name);
                setOpen(false);
              } else if (trimmed.length >= 2) {
                void handleRequestCreate();
              }
            }
          }}
          className={inputClass}
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => {
            if (!open) setQuery(selectedOption?.name || "");
            setOpen((v) => !v);
          }}
          aria-label={`Toggle ${entityLabel} list`}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6E685F]"
        >
          <ChevronDown className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </div>

      {open && (
        <div className="absolute z-40 left-0 right-0 mt-1.5 bg-white border border-[#E6DFD3] rounded-2xl shadow-xl max-h-60 overflow-y-auto p-1.5 space-y-0.5">
          {rankedMatches.length > 0 ? (
            rankedMatches.map(({ option, isFuzzy }) => {
              const isSelected = option.id === selectedId;
              return (
                <button
                  key={option.id}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onSelect(option);
                    setQuery(option.name);
                    setOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between gap-2 transition ${
                    isSelected
                      ? "bg-[#FAF8F5] font-semibold text-[#141418]"
                      : "hover:bg-[#FAF8F5] text-[#2A292E]"
                  }`}
                >
                  <span className="truncate">{option.name}</span>
                  <span className="inline-flex items-center gap-1 shrink-0">
                    {isFuzzy && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-medium">
                        <Sparkles className="w-2.5 h-2.5" />
                        Did you mean?
                      </span>
                    )}
                    {isSelected && <Check className="w-3.5 h-3.5 text-[#8A6D3B]" />}
                  </span>
                </button>
              );
            })
          ) : (
            <div className="px-3 py-2 text-xs text-[#6E685F]">
              No matching {entityLabel.toLowerCase()} found.
            </div>
          )}

          {trimmed.length >= 2 && !exactMatch && (
            <div className="pt-1 mt-1 border-t border-[#F0EAE0]">
              <button
                type="button"
                disabled={creating}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => void handleRequestCreate()}
                className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-[#8A6D3B] bg-[#FAF8F5] hover:bg-[#EFE9DF] flex items-center gap-1.5 transition"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {creating
                    ? `Adding "${trimmed}"...`
                    : `Create new ${entityLabel.toLowerCase()} "${trimmed}"`}
                </span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
