import {
  SCAN_PANEL_ALTERNATIVE_LIMIT,
  SCAN_SAVE_STATES_WITHOUT_VALUE,
} from "./constants/scan-session-summary.constant";
import type { PlayingCard } from "./interfaces/card.interface";
import type {
  ScanSessionSummary,
  ScanSessionSummaryEntry,
} from "./interfaces/scan-session-summary.interface";

export function summarizeScanSession<TEntry extends ScanSessionSummaryEntry>(
  entries: readonly TEntry[],
  savedPriceOf: (entry: TEntry) => number | null,
): ScanSessionSummary {
  let count = 0;
  let value = 0;
  let pricedCount = 0;
  for (const entry of entries) {
    if (entry.saveState === "removed") continue;
    count += 1;
    if (!entry.isMatched || SCAN_SAVE_STATES_WITHOUT_VALUE.includes(entry.saveState)) continue;
    const price = savedPriceOf(entry);
    if (price == null) continue;
    value += price;
    pricedCount += 1;
  }
  return { count, value: pricedCount > 0 ? value : null };
}

export function scanPanelAlternatives<TCard extends Pick<PlayingCard, "id" | "lang">>(
  matchedCard: Pick<PlayingCard, "id" | "lang">,
  alternatives: readonly TCard[] | undefined,
  limit = SCAN_PANEL_ALTERNATIVE_LIMIT,
): TCard[] {
  const seen = new Set([`${matchedCard.id}:${matchedCard.lang ?? ""}`]);
  const picked: TCard[] = [];
  for (const alternative of alternatives ?? []) {
    const key = `${alternative.id}:${alternative.lang ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    picked.push(alternative);
    if (picked.length >= limit) break;
  }
  return picked;
}

export function canFixScanInPlace(saveState: ScanSessionSummaryEntry["saveState"]): boolean {
  return saveState === "saved" || saveState === "inPile";
}
