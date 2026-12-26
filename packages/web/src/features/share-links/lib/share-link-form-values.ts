import type { MonitorLinkFormValues } from "@/schemas/monitor-link.schema";
import {
  DEFAULT_SHARE_LINK_PURPOSE,
  DEFAULT_SHARE_LINK_REQUIRES_GUEST_ACCOUNT,
  DEFAULT_SHARE_LINK_REQUIRES_GUEST_CONTACT,
  DEFAULT_SHARE_LINK_SHOWS_PRICES,
  DEFAULT_SHARE_LINK_SHOWS_SCANS,
  DEFAULT_SHARE_LINK_SHOWS_STATS,
  type OrgShareLink,
  type ShareLinkPurpose,
  type ShareLinkUpdateRequest,
} from "@magic-vault/shared";

export function newShareLinkFormValues(
  expiresInDays: number,
  purpose: ShareLinkPurpose = DEFAULT_SHARE_LINK_PURPOSE,
): MonitorLinkFormValues {
  return {
    purpose,
    expiresInDays: String(expiresInDays),
    expiresInHours: "",
    showPrices: DEFAULT_SHARE_LINK_SHOWS_PRICES,
    showsScans: DEFAULT_SHARE_LINK_SHOWS_SCANS,
    showsStats: DEFAULT_SHARE_LINK_SHOWS_STATS,
    requireGuestContact: DEFAULT_SHARE_LINK_REQUIRES_GUEST_CONTACT,
    requireGuestAccount: DEFAULT_SHARE_LINK_REQUIRES_GUEST_ACCOUNT,
    label: "",
    isPublic: false,
    shortDomain: null,
  };
}

export function editedShareLinkFormValues(
  link: OrgShareLink,
  expiresInDays: number,
): MonitorLinkFormValues {
  return {
    ...newShareLinkFormValues(expiresInDays, link.purpose),
    showPrices: link.showsPrices,
    showsScans: link.showsScans,
    showsStats: link.showsStats !== false,
    requireGuestContact: link.requiresGuestContact !== false,
    requireGuestAccount: link.requiresGuestAccount === true,
    label: link.label ?? "",
    isPublic: link.isPublic === true,
    shortDomain: link.shortDomain ?? null,
  };
}

export function shareLinkUpdateRequest(values: MonitorLinkFormValues): ShareLinkUpdateRequest {
  return {
    label: values.label,
    showPrices: values.showPrices,
    showsScans: values.showsScans,
    showsStats: values.showsStats,
    requireGuestContact: values.requireGuestContact,
    requireGuestAccount: values.requireGuestAccount,
    shortDomain: values.shortDomain,
  };
}
