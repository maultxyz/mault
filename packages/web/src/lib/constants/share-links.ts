export const QR_CODE_IMAGE_OPTIONS = { margin: 1, width: 220 } as const;
export const SHARE_LINK_GUEST_KEY_STORAGE_KEY = "mault:share-link-guest-key";
export const SHARE_LINK_GUEST_NAME_STORAGE_KEY = "mault:share-link-guest-name";
export const SHARE_LINK_GUEST_CONTACT_STORAGE_KEY = "mault:share-link-guest-contact";
export const SHARE_LINK_GUEST_CLAIMS_STORAGE_KEY = "mault:share-link-guest-claims";
export const SHARE_LINK_GUEST_KEY_BYTES = 24;
export const SHARE_LINKS_QUERY_KEY = ["share-links"] as const;
export const SHARED_CARD_LINKS_QUERY_KEY = [...SHARE_LINKS_QUERY_KEY, "cards"] as const;
export const SHARE_LINK_LIST_CLASS =
  "flex shrink-0 flex-col divide-y divide-border rounded-lg bg-foreground/6";
export const SHARE_LINK_DIALOG_CLASS = "md:max-w-lg";
export const SHARE_LINK_LIST_SKELETON_ROWS = 2;
export const PUBLIC_SHARE_LINK_QUERY_KEY = "public-share-link";
