import {
  DEFAULT_SHARE_LINK_REQUIRES_GUEST_ACCOUNT,
  DEFAULT_SHARE_LINK_REQUIRES_GUEST_CONTACT,
  DEFAULT_SHARE_LINK_SHOWS_PRICES,
  DEFAULT_SHARE_LINK_SHOWS_SCANS,
  DEFAULT_SHARE_LINK_SHOWS_STATS,
} from "@magic-vault/shared";
import type { ShareLinkEditableOptions } from "@/lib/interfaces/share-links";
export const QR_CODE_QUIET_ZONE_MODULES = 2;
export const QR_CODE_MAX_SIZE = 260;
export const SHARE_LINKS_QUERY_KEY = "share-links";
export const SHARE_LINK_SUBJECT_GUID_PARAM = "subjectGuid";
export const SHORT_LINK_QUERY_KEY = "short-link";
export const PUBLIC_SHARE_LINK_QUERY_KEY = "public-share-link";
export const COLLECTION_SHARE_LINKS_MANAGE_OPTION = "manage";
export const SHARED_CARD_LINKS_QUERY_SEGMENT = "cards";

export const DEFAULT_SHARE_LINK_OPTIONS: ShareLinkEditableOptions = {
  label: "",
  showsPrices: DEFAULT_SHARE_LINK_SHOWS_PRICES,
  showsScans: DEFAULT_SHARE_LINK_SHOWS_SCANS,
  showsStats: DEFAULT_SHARE_LINK_SHOWS_STATS,
  requiresGuestContact: DEFAULT_SHARE_LINK_REQUIRES_GUEST_CONTACT,
  requiresGuestAccount: DEFAULT_SHARE_LINK_REQUIRES_GUEST_ACCOUNT,
  shortDomain: null,
};
