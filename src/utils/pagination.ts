import { PaginationQuery, PaginatedResult } from "../types/common";

export interface NormalizedPagination {
  page: number;
  limit: number;
  skip: number;
  sort: Record<string, 1 | -1>;
  search?: string;
}

/** Parses + clamps raw query params into safe pagination/sort options. */
export function normalizePagination(query: PaginationQuery): NormalizedPagination {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const sortField = (query.sort as string) || "createdAt";
  const order: 1 | -1 = query.order === "asc" ? 1 : -1;
  return {
    page,
    limit,
    skip: (page - 1) * limit,
    sort: { [sortField]: order },
    search: query.search?.toString().trim() || undefined,
  };
}

export function buildPaginatedResult<T>(
  items: T[],
  total: number,
  page: number,
  limit: number
): PaginatedResult<T> {
  const totalPages = Math.ceil(total / limit) || 1;
  return {
    items,
    meta: {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    },
  };
}
