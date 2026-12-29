export const LIBRARY_VIEWS = ["collections", "sets", "storage", "trades", "lookingFor"] as const;
export const LIBRARY_COLLECTION_SORTS = ["recent", "name", "value", "cards"] as const;
export const LIBRARY_PREVIEW_FAN = { maxCards: 3, thumbnailWidth: 26, offset: 7, rotationStepDegrees: 7 } as const;
export const LIBRARY_PREVIEW_FAN_WIDTH = LIBRARY_PREVIEW_FAN.thumbnailWidth + LIBRARY_PREVIEW_FAN.offset * (LIBRARY_PREVIEW_FAN.maxCards - 1);
export const LIBRARY_SUMMARY_SKELETON_WIDTHS = { value: 120, detail: 180 } as const;
