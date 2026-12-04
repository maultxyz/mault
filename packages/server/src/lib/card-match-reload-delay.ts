import {
  CARD_MATCH_INDEX_RELOAD_MAX_DELAY_MS,
  CARD_MATCH_INDEX_RELOAD_QUIET_MS,
} from "./constants/card-search";
import type { PendingCatalogChange } from "./interfaces/card-match-index";

export function withObservedCatalogSignature(
  pending: PendingCatalogChange | null,
  signature: string,
  now: number,
): PendingCatalogChange {
  if (!pending) return { signature, changedAt: now, firstChangedAt: now };
  if (pending.signature === signature) return pending;
  return { signature, changedAt: now, firstChangedAt: pending.firstChangedAt };
}

export function isPendingCatalogChangeDue(
  pending: PendingCatalogChange,
  now: number,
): boolean {
  return (
    now - pending.changedAt >= CARD_MATCH_INDEX_RELOAD_QUIET_MS ||
    now - pending.firstChangedAt >= CARD_MATCH_INDEX_RELOAD_MAX_DELAY_MS
  );
}
