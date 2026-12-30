import type { IconName } from "@/lib/interfaces/ui";

export const TAB_ICONS: Record<string, IconName> = {
  index: "home",
  scan: "scan",
  collections: "collections",
  "buy-and-sell": "cards",
  search: "search",
};

export const SCAN_TAB_PATHNAME = "/scan";

export const SHEET_ROUTE_PATTERN = /^\/(card\/|trade-offer\/|sent-trade-offer\/|unmatched-card$|set-completion\/card$|collection-new$|collection-edit$|collection-empty$|collection-csv-import$|storage-name$|storage-series$|storage-plan$|storage-bulk-size$|preset-description$|sorter-name$|sorter-wifi$|share-link$|trade-links$|settings\/invite-member$|settings\/webhook-edit$|settings\/api-key-new$|settings\/personal-api-key-new$|settings\/raspberry-pi-link$|settings\/raspberry-pi-setup$|settings\/raspberry-pi-rename$|settings\/employee-title$|raspberry-pi-run$|settings\/stats-sync-key-new$|settings\/stats-sync-connect$|settings\/sound-clip-name$|settings\/sound-rule$|settings\/led-rule$|settings\/notification-rule$|settings\/change-email$|settings\/change-password$|business\/intake-new$|business\/intake-accept$|business\/intake-transfer$|business\/pick-new$|business\/substitute$|business\/shop-catalog-link$|business\/reprice$|business\/set-prices$|business\/intake-receipt$|business\/packing-slip$|business\/accuracy-start$)/;
export const UNFRAMED_STACK_ROUTE_NAMES = new Set([
  "(tabs)",
  "session-recap",
  "card/[scanId]",
  "unmatched-card",
  "set-completion/card",
  "collection-new",
  "collection-edit",
  "collection-empty",
  "collection-csv-import",
  "storage-name",
  "storage-series",
  "storage-plan",
  "storage-bulk-size",
  "preset-description",
  "sorter-name",
  "sorter-wifi",
  "settings/invite-member",
  "settings/webhook-edit",
  "settings/api-key-new",
  "settings/personal-api-key-new",
  "settings/stats-sync-key-new",
  "settings/stats-sync-connect",
  "settings/sound-clip-name",
  "settings/sound-rule",
  "settings/led-rule",
  "settings/notification-rule",
  "settings/change-email",
  "settings/change-password",
  "settings/employee-title",
  "business/intake-new",
  "business/intake-accept",
  "business/intake-transfer",
  "business/pick-new",
  "business/substitute",
  "business/shop-catalog-link",
  "business/intake-receipt",
  "share-link",
  "trade-offer/[guid]",
  "sent-trade-offer/[guid]",
  "storage-card-scan",
  "trade/scan",
  "batch-scan",
  "desktop-camera/[guid]",
]);

export const ANDROID_TAB_SYMBOLS = {
  index: "home",
  scan: "document_scanner",
  collections: "collections_bookmark",
  "buy-and-sell": "playing_cards",
  search: "search",
} as const;
