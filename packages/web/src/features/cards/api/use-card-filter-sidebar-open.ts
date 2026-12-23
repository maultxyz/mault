import { usePersistedFlag } from "@/hooks/use-persisted-state";
import { CARD_FILTER_SIDEBAR_HIDDEN_STORAGE_KEY } from "@/lib/constants/cards";
import { useCallback } from "react";

export function useCardFilterSidebarOpen() {
  const [isHidden, setIsHidden] = usePersistedFlag(CARD_FILTER_SIDEBAR_HIDDEN_STORAGE_KEY);
  const setIsOpen = useCallback((isOpen: boolean) => setIsHidden(!isOpen), [setIsHidden]);
  return [!isHidden, setIsOpen] as const;
}
