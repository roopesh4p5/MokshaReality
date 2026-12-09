"use client";

import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PaginationControls } from "./PaginationControls";
import type { PaginationMeta } from "@/lib/pagination";

export function UrlPaginationControls({
  pagination,
  basePath = "/projects",
  itemLabel = "projects",
}: {
  pagination: PaginationMeta;
  basePath?: string;
  itemLabel?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function navigateWith(updates: { page?: number; limit?: number }) {
    const next = new URLSearchParams(searchParams.toString());
    if (updates.page !== undefined) {
      if (updates.page <= 1) next.delete("page");
      else next.set("page", String(updates.page));
    }
    if (updates.limit !== undefined) {
      next.set("limit", String(updates.limit));
      next.delete("page");
    }
    const qs = next.toString();
    router.push(qs ? `${basePath}?${qs}` : basePath);
  }

  return (
    <PaginationControls
      pagination={pagination}
      itemLabel={itemLabel}
      onPageChange={(nextPage) => navigateWith({ page: nextPage })}
      onLimitChange={(nextLimit) => navigateWith({ limit: nextLimit })}
    />
  );
}
