import type { PageParams, PageWindow } from "./interfaces/paging";

export function resolveCountedPageWindow(
  params: PageParams,
  total: number,
  selectedIndex: number,
): Omit<PageWindow, "guids"> {
  const pageCount = Math.max(Math.ceil(total / params.pageSize), 1);
  const requested =
    params.page === null && selectedIndex >= 0
      ? Math.floor(selectedIndex / params.pageSize) + 1
      : (params.page ?? 1);
  const page = Math.min(requested, pageCount);
  return {
    total,
    page,
    pageSize: params.pageSize,
    offset: (page - 1) * params.pageSize,
  };
}
