export const LIBRARY_VIEWS = ["collections", "storage", "trades"] as const;
export const LIBRARY_VALUE_MODES = ["value", "change"] as const;
export const LIBRARY_CHANGE_SPARKLINE = { width: 64, height: 28, strokeWidth: 1.5, baselineDash: "1 3" } as const;
export const LIBRARY_CHANGE_PILL_MIN_WIDTH = 88;
export const LIBRARY_COLLECTION_SORTS = ["recent", "name", "value", "cards"] as const;
export const LIBRARY_PREVIEW_FAN = { maxCards: 3, thumbnailWidth: 26, offset: 7, rotationStepDegrees: 7 } as const;
export const LIBRARY_PREVIEW_FAN_WIDTH = LIBRARY_PREVIEW_FAN.thumbnailWidth + LIBRARY_PREVIEW_FAN.offset * (LIBRARY_PREVIEW_FAN.maxCards - 1);
export const LIBRARY_SUMMARY_SKELETON_WIDTHS = { value: 120, detail: 180 } as const;
