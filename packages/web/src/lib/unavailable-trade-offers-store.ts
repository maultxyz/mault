import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
const noOfferGuids: string[] = [];
let reviewedOfferGuids: string[] = noOfferGuids;

function setReviewedOfferGuids(guids: string[]): void {
  reviewedOfferGuids = guids;
  listeners.forEach((listener) => listener());
}

export function openUnavailableTradeOffers(guids: string[]): void {
  setReviewedOfferGuids(guids);
}

export function closeUnavailableTradeOffers(): void {
  setReviewedOfferGuids(noOfferGuids);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useReviewedUnavailableOfferGuids(): string[] {
  return useSyncExternalStore(
    subscribe,
    () => reviewedOfferGuids,
    () => noOfferGuids,
  );
}
