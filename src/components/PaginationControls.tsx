"use client";

import React from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { ALLOWED_PAGE_SIZES, PaginationMeta } from "@/lib/pagination";

export function PaginationControls({
  pagination,
  loading = false,
  onPageChange,
  onLimitChange,
  itemLabel = "items",
}: {
  pagination: PaginationMeta;
  loading?: boolean;
  onPageChange: (nextPage: number) => void;
  onLimitChange: (nextLimit: number) => void;
  itemLabel?: string;
}) {
  const { page, limit, total, totalPages, hasNextPage, hasPrevPage } = pagination;
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = total === 0 ? 0 : Math.min(page * limit, total);

  return (
    <div className="bg-white border border-[#E6DFD3] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#5D5850]">
      <div className="flex items-center gap-2">
        {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#8A6D3B]" />}
        <span>
          Showing{" "}
          <strong className="text-[#141418]">
            {start}–{end}
          </strong>{" "}
          of <strong className="text-[#141418]">{total}</strong> {itemLabel}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex items-center gap-2">
          <span className="text-[#6E685F]">Per page</span>
          <select
            value={limit}
            disabled={loading}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            aria-label="Items per page"
            className="px-2.5 py-1.5 rounded-xl border border-[#E2DAD0] bg-[#FAF8F5] text-xs font-semibold text-[#141418] focus:outline-none focus:border-[#C8A46B]"
          >
            {ALLOWED_PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>

        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            disabled={!hasPrevPage || loading}
            onClick={() => onPageChange(page - 1)}
            aria-label="Previous page"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#D8CFC0] bg-white text-xs font-semibold text-[#141418] hover:border-[#C8A46B] disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Prev
          </button>

          <span className="px-2.5 text-xs font-medium text-[#141418]">
            Page {page} / {totalPages}
          </span>

          <button
            type="button"
            disabled={!hasNextPage || loading}
            onClick={() => onPageChange(page + 1)}
            aria-label="Next page"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#D8CFC0] bg-white text-xs font-semibold text-[#141418] hover:border-[#C8A46B] disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            Next
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
