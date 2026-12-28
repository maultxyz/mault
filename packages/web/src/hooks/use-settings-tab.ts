import { SETTINGS_TAB_PARAM } from "@/lib/constants/settings";
import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

export function useSettingsTab<T extends string>(tabs: readonly T[]) {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get(SETTINGS_TAB_PARAM);
  const activeTab = tabs.find((tab) => tab === requestedTab) ?? tabs[0];

  const setActiveTab = useCallback(
    (tab: T) =>
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          next.set(SETTINGS_TAB_PARAM, tab);
          return next;
        },
        { replace: true },
      ),
    [setSearchParams],
  );

  return [activeTab, setActiveTab] as const;
}
