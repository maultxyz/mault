import { STORAGE_PAGE_SEARCH_PARAM, STORAGE_VIEW_SEARCH_PARAM } from "@/lib/constants/storage";
import type { StorageLocationView, StorageLocationViewState } from "@/lib/interfaces/storage";
import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

export function useStorageLocationView(): StorageLocationViewState {
  const [searchParams, setSearchParams] = useSearchParams();
  const view: StorageLocationView =
    searchParams.get(STORAGE_VIEW_SEARCH_PARAM) === "verify" ? "verify" : "cards";
  const changeView = useCallback(
    (next: StorageLocationView) =>
      setSearchParams(
        (params) => {
          if (next === "cards") params.delete(STORAGE_VIEW_SEARCH_PARAM);
          else params.set(STORAGE_VIEW_SEARCH_PARAM, next);
          params.delete(STORAGE_PAGE_SEARCH_PARAM);
          return params;
        },
        { replace: true },
      ),
    [setSearchParams],
  );
  return { view, changeView };
}
