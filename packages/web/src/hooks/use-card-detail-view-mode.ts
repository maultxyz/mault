import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  getCardDetailViewMode,
  getServerCardDetailViewMode,
  setCardDetailViewMode,
  subscribeToCardDetailViewMode,
} from "@/lib/card-detail-view-mode";
import type { CardDetailViewMode } from "@/lib/interfaces/cards";
import { useSyncExternalStore } from "react";

export function useCardDetailViewMode() {
  const mode = useSyncExternalStore(
    subscribeToCardDetailViewMode,
    getCardDetailViewMode,
    getServerCardDetailViewMode,
  );
  return [mode, setCardDetailViewMode] as const;
}

export function useEffectiveCardDetailViewMode(isReviewing: boolean): CardDetailViewMode {
  const isMobile = useIsMobile();
  const [mode] = useCardDetailViewMode();
  return isMobile || isReviewing ? "page" : mode;
}
