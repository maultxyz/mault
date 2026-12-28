import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { showUnmatchedExportCards } from "@/lib/unmatched-export-cards";
import type { ExportAdapter, UnmatchedExportCard } from "@magic-vault/shared";

export function useIncludesUnmatchedExportCards(): boolean {
  return useFeatureFlag("unmatchedExportCardsWarning");
}

export async function warnAboutUnmatchedExportCards(
  adapter: ExportAdapter,
  cards: UnmatchedExportCard[],
  exportName: string,
): Promise<void> {
  if (!adapter.productMatch || cards.length === 0) return;
  await showUnmatchedExportCards({ cards, source: adapter.productMatch.source, exportName });
}
