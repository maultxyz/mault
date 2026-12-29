import type { ScanPileFilingChoices, ScanPileStoreState } from "@/lib/interfaces/scanner";

export const JPEG_DATA_URL_PREFIX = "data:image/jpeg;base64,";

export const EMPTY_SCAN_PILE: ScanPileStoreState = { scope: null, cards: [] };

export const EMPTY_SCAN_PILE_FILING_CHOICES: ScanPileFilingChoices = {
  collectionGuidsByGameLang: {},
  storageLocationGuid: null,
};

export const NO_STORAGE_LOCATION_OPTION_VALUE = "none";
export const SCAN_PILE_EXPORT_SLUG = "pile";
export const SCAN_PILE_DELETE_COUNTDOWN_SECONDS = 5;
