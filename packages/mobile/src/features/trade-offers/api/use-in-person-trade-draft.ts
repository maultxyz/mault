import { useSyncExternalStore } from "react";
import { readInPersonTradeDraft, subscribeToInPersonTradeDraft } from "@/features/trade-offers/lib/in-person-trade-draft";
import type { InPersonTradeDraft } from "@/lib/interfaces/trade";

export function useInPersonTradeDraft(): InPersonTradeDraft {
  return useSyncExternalStore(subscribeToInPersonTradeDraft, readInPersonTradeDraft);
}
