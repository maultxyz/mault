import {
  DEFAULT_SHARE_LINK_PURPOSE,
  DEFAULT_SHARE_LINK_REQUIRES_GUEST_ACCOUNT,
  DEFAULT_SHARE_LINK_REQUIRES_GUEST_CONTACT,
  DEFAULT_SHARE_LINK_SHOWS_PRICES,
  DEFAULT_SHARE_LINK_SHOWS_SCANS,
  DEFAULT_SHARE_LINK_SHOWS_STATS,
} from "@magic-vault/shared";
import { apiPost } from "@/lib/api/client";
import type {
  MonitorLink,
  MonitorLinkInfo,
  Result,
  ShareLinkCreateResult,
  ShareLinkPurpose,
} from "@magic-vault/shared";
import { API_BASE } from "@/lib/constants/api";

export function createMonitorLink(
  collectionGuid: string,
  expiresInDays: number,
  showPrices = DEFAULT_SHARE_LINK_SHOWS_PRICES,
  purpose: ShareLinkPurpose = DEFAULT_SHARE_LINK_PURPOSE,
  requireGuestContact = DEFAULT_SHARE_LINK_REQUIRES_GUEST_CONTACT,
  requireGuestAccount = DEFAULT_SHARE_LINK_REQUIRES_GUEST_ACCOUNT,
  showsScans = DEFAULT_SHARE_LINK_SHOWS_SCANS,
  label = "",
  expiresInHours: number | null = null,
  isPublic = false,
  showsStats = DEFAULT_SHARE_LINK_SHOWS_STATS,
  shortDomain: string | null = null,
): Promise<ShareLinkCreateResult<MonitorLink>> {
  return apiPost<ShareLinkCreateResult<MonitorLink>>(
    `/api/collections/${collectionGuid}/monitor-link`,
    {
      expiresInDays,
      ...(expiresInHours === null ? {} : { expiresInHours }),
      showPrices,
      showsScans,
      purpose,
      requireGuestContact,
      requireGuestAccount,
      ...(label ? { label } : {}),
      ...(isPublic ? { isPublic } : {}),
      ...(showsStats ? {} : { showsStats }),
      ...(shortDomain ? { shortDomain } : {}),
    },
  );
}

export function revokeMonitorLinks(
  collectionGuid: string,
): Promise<Result<null>> {
  return apiPost<Result<null>>(
    `/api/collections/${collectionGuid}/monitor-link/revoke`,
  );
}

export async function verifyMonitorLink(
  token: string,
): Promise<Result<MonitorLinkInfo>> {
  const params = new URLSearchParams({ token });
  const res = await fetch(`${API_BASE}/api/public/monitor-link?${params}`);
  return res.json();
}

