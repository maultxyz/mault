import type { ScanPileFilingChoices, ScanPileStoreState } from "@/lib/interfaces/scanner";

export const EMPTY_SCAN_PILE: ScanPileStoreState = { scope: null, cards: [] };

export const EMPTY_SCAN_PILE_FILING_CHOICES: ScanPileFilingChoices = {
  collectionGuidsByGameLang: {},
  storageLocationGuid: null,
};
