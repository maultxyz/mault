import type { DataSectionChoice } from "../interfaces/install";

export const DATA_SECTIONS_SCRIPT = "data-sections";

export const DATA_SECTION_CHOICES: readonly DataSectionChoice[] = [
  {
    key: "scanPhotos",
    label: "Scan photos",
    hint: "the camera photo of every scanned card; without object storage they take the most database space",
  },
  {
    key: "scanDiagnostics",
    label: "Scan diagnostics",
    hint: "how each card was identified, for troubleshooting matching",
  },
  {
    key: "changeHistory",
    label: "Change history",
    hint: "a log of changes to cards, presets and settings, with history views and rollbacks",
  },
  {
    key: "priceHistory",
    label: "Price history",
    hint: "each card's daily market price, for price charts",
  },
  {
    key: "scanStats",
    label: "Scan statistics",
    hint: "one record per scan, for the staff report, leaderboards and admin metrics",
  },
  {
    key: "restorableDeletes",
    label: "Restorable deletes",
    hint: "deleted items stay for a week so they can be restored",
  },
];
