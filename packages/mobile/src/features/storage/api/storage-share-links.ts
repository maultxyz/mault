import {
  SHARE_LINKS_PER_SUBJECT_MAX,
  throwIfShareLinkLimitReached,
  type Result,
  type ShareLinkCreateResult,
  type ShareLinkPurpose,
  type StorageShareLink,
} from "@magic-vault/shared";
import { apiPost, unwrap } from "@/lib/api/client";

export async function createStorageShareLink(
  locationGuid: string,
  expiresInDays: number,
  showPrices: boolean,
  purpose: ShareLinkPurpose,
  requireGuestContact: boolean,
  requireGuestAccount: boolean,
  showsScans: boolean,
  expiresInHours: number,
): Promise<StorageShareLink> {
  const result = await apiPost<ShareLinkCreateResult<StorageShareLink>>(`/api/storage-locations/${locationGuid}/share-link`, {
    expiresInDays,
    expiresInHours,
    showPrices,
    purpose,
    requireGuestContact,
    requireGuestAccount,
    showsScans,
  });
  throwIfShareLinkLimitReached(result, SHARE_LINKS_PER_SUBJECT_MAX.storage);
  return unwrap(Promise.resolve(result));
}

export function revokeStorageShareLinks(locationGuid: string): Promise<unknown> {
  return unwrap(apiPost<Result<unknown>>(`/api/storage-locations/${locationGuid}/share-link/revoke`));
}

