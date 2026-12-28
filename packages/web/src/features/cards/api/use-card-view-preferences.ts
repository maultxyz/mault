import {
  usePersistedFlag,
  usePersistedState,
} from "@/hooks/use-persisted-state";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { CARD_GRID_DENSITIES } from "@/lib/constants/card-grid";
import {
  CARD_GRID_DENSITY_STORAGE_KEY,
  CARD_GROUP_DUPLICATES_STORAGE_KEY,
  CARD_REVIEW_LAYOUT_STORAGE_KEY,
  CARD_SCAN_TIMELINE_STORAGE_KEY,
  CARD_VIEW_MODE_STORAGE_KEY,
  PHONE_REVIEW_LAYOUT_STORAGE_KEY,
  STORAGE_CARD_VIEW_MODE_STORAGE_KEY,
} from "@/lib/constants/storage-keys";
import { isScanTimelineGrouping } from "@magic-vault/shared";
import type {
  CardGridDensity,
  CardScanTimeline,
  CardViewMode,
  PhoneReviewLayout,
  ReviewLayout,
} from "@/lib/interfaces/cards";

function parseCardViewMode(stored: string | null): CardViewMode {
  return stored === "list" ? "list" : "grid";
}

function parseCardScanTimeline(stored: string | null): CardScanTimeline {
  return isScanTimelineGrouping(stored) ? stored : "off";
}

function parseStorageCardViewMode(stored: string | null): CardViewMode {
  return stored === "list" ? "list" : "grid";
}

function parseReviewLayout(stored: string | null): ReviewLayout {
  return stored === "single" ? "single" : "grid";
}

function parsePhoneReviewLayout(stored: string | null): PhoneReviewLayout {
  return stored === "grid" ? "grid" : "swipe";
}

function parseCardGridDensity(stored: string | null): CardGridDensity {
  return (
    CARD_GRID_DENSITIES.find((density) => density === stored) ?? "comfortable"
  );
}

export function useCardViewPreferences() {
  const [viewMode, handleViewModeChange] = usePersistedState(
    CARD_VIEW_MODE_STORAGE_KEY,
    parseCardViewMode,
  );
  const [groupDuplicates, handleGroupDuplicatesChange] = usePersistedFlag(
    CARD_GROUP_DUPLICATES_STORAGE_KEY,
  );
  const [scanTimeline, handleScanTimelineChange] = usePersistedState(
    CARD_SCAN_TIMELINE_STORAGE_KEY,
    parseCardScanTimeline,
  );
  return {
    viewMode,
    handleViewModeChange,
    groupDuplicates,
    handleGroupDuplicatesChange,
    scanTimeline,
    handleScanTimelineChange,
  };
}

export function useStorageCardViewMode() {
  return usePersistedState(
    STORAGE_CARD_VIEW_MODE_STORAGE_KEY,
    parseStorageCardViewMode,
  );
}

export function useCardGridDensity() {
  return usePersistedState(CARD_GRID_DENSITY_STORAGE_KEY, parseCardGridDensity);
}

export function useReviewLayout() {
  const isSwipeReviewEnabled = useSwipeReviewEnabled();
  const [layout, setLayout] = usePersistedState(CARD_REVIEW_LAYOUT_STORAGE_KEY, parseReviewLayout);
  return [isSwipeReviewEnabled ? "grid" : layout, setLayout] as const;
}

export function useSwipeReviewEnabled(): boolean {
  const isMobile = useIsMobile();
  return useFeatureFlag("swipeReview") && isMobile;
}

export function usePhoneReviewLayout() {
  return usePersistedState(PHONE_REVIEW_LAYOUT_STORAGE_KEY, parsePhoneReviewLayout);
}
