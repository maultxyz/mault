import {
  SHARE_LINKS_PER_SUBJECT_MAX,
  throwIfShareLinkLimitReached,
  type Result,
  type ShareLinkCreateResult,
  type StorageShareLink,
} from "@magic-vault/shared";
import { apiPost, unwrap } from "@/lib/api/client";
import type { ShareLinkCreateOptions } from "@/lib/interfaces/share-links";

export async function createStorageShareLink(
  locationGuid: string,
  { isPublic, label, ...options }: ShareLinkCreateOptions,
): Promise<StorageShareLink> {
  const result = await apiPost<ShareLinkCreateResult<StorageShareLink>>(`/api/storage-locations/${locationGuid}/share-link`, {
    ...options,
    ...(isPublic ? { isPublic } : {}),
    ...(label.trim() ? { label: label.trim() } : {}),
  });
  throwIfShareLinkLimitReached(result, SHARE_LINKS_PER_SUBJECT_MAX.storage);
  return unwrap(Promise.resolve(result));
}

export function revokeStorageShareLinks(locationGuid: string): Promise<unknown> {
  return unwrap(apiPost<Result<unknown>>(`/api/storage-locations/${locationGuid}/share-link/revoke`));
}

