import { apiPost } from "@/lib/api/client";
import { API_BASE } from "@/lib/constants/api";
import {
  type Result,
  type ShareLinkPurpose,
  type ShareLinkCreateResult,
  type StorageShareLink,
  type StorageShareLinkInfo,
} from "@magic-vault/shared";

export function createStorageShareLink(
  locationGuid: string,
  expiresInDays: number,
  showPrices: boolean,
  purpose: ShareLinkPurpose,
  requireGuestContact: boolean,
  requireGuestAccount: boolean,
  showsScans: boolean,
  label = "",
  expiresInHours: number | null = null,
  isPublic = false,
  shortDomain: string | null = null,
): Promise<ShareLinkCreateResult<StorageShareLink>> {
  return apiPost<ShareLinkCreateResult<StorageShareLink>>(
    `/api/storage-locations/${locationGuid}/share-link`,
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
      ...(shortDomain ? { shortDomain } : {}),
    },
  );
}

export function revokeStorageShareLinks(
  locationGuid: string,
): Promise<Result<null>> {
  return apiPost<Result<null>>(
    `/api/storage-locations/${locationGuid}/share-link/revoke`,
  );
}

export async function verifyStorageShareLink(
  token: string,
): Promise<Result<StorageShareLinkInfo>> {
  const params = new URLSearchParams({ token });
  const response = await fetch(
    `${API_BASE}/api/public/storage-share-link?${params}`,
  );
  return response.json();
}

