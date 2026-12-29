export const FIRST_EDITION_STAMP = "1st Edition";

export const UNLIMITED_EDITION_STAMP = "Unlimited";

export const YUGIOH_EDITION_STAMPS = {
  firstEdition: FIRST_EDITION_STAMP,
  unlimited: UNLIMITED_EDITION_STAMP,
  limitedEdition: "Limited Edition",
} as const;

export const YUGIOH_EDITION_STAMP_OPTIONS: string[] = Object.values(YUGIOH_EDITION_STAMPS);
