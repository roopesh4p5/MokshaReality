export const ALLOWED_PAGE_SIZES = [50, 100, 200] as const;
export const DEFAULT_PAGE_SIZE = 50;
export const MAX_PAGE_SIZE = 200;

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ParsedPaginationQuery {
  page: number;
  limit: number;
  skip: number;
  q: string;
}

function readParam(
  source: URLSearchParams | Record<string, string | undefined>,
  key: string
): string {
  if (source instanceof URLSearchParams) {
    return (source.get(key) ?? "").trim();
  }
  return (source[key] ?? "").trim();
}

/**
 * Parses `page`, `limit` (or `pageSize`), and `q` (or `search`) from request query params.
 * Defaults to page 1 and limit 50, capping limit at 200.
 */
export function parsePaginationParams(
  source: URLSearchParams | Record<string, string | undefined>
): ParsedPaginationQuery {
  const rawPage = Number.parseInt(readParam(source, "page"), 10);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;

  const rawLimitStr = readParam(source, "limit") || readParam(source, "pageSize");
  const rawLimit = Number.parseInt(rawLimitStr, 10);
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(rawLimit, MAX_PAGE_SIZE)
      : DEFAULT_PAGE_SIZE;

  const q = readParam(source, "q") || readParam(source, "search");

  return {
    page,
    limit,
    skip: (page - 1) * limit,
    q,
  };
}

export function buildPaginationMeta({
  page,
  limit,
  total,
}: {
  page: number;
  limit: number;
  total: number;
}): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  return {
    page: safePage,
    limit,
    total,
    totalPages,
    hasNextPage: safePage < totalPages,
    hasPrevPage: safePage > 1,
  };
}

export function getFollowUpDueCutoff(daysAhead = 3): Date {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() + daysAhead);
  return cutoff;
}
