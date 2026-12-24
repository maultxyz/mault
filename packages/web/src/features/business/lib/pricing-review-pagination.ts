import type { ListPaginationProps } from "@/lib/interfaces/pagination";

export function pricingReviewPagination(
  data: { page: number; pageSize: number; total: number; entries: readonly unknown[] } | null | undefined,
  setPage: (page: number) => void,
): ListPaginationProps["pagination"] | null {
  if (!data) return null;
  const start = (data.page - 1) * data.pageSize;
  return {
    page: data.page,
    pageCount: Math.max(Math.ceil(data.total / data.pageSize), 1),
    from: start + 1,
    to: start + data.entries.length,
    total: data.total,
    setPage,
  };
}
