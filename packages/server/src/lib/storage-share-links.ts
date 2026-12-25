import { db } from "../db";
import { STORAGE_SHARE_LINK_ISSUER } from "./constants/auth";
import type { StorageShareLinkClaims, VerifiedShareToken } from "./interfaces/share-tokens";
import {
  SHARE_LINK_CACHE_MAX_ENTRIES,
  SHARE_LINK_CLAIMS_CACHE_TTL_MS,
} from "./constants/api-keys";
import { shareLinkLifetime } from "./share-link-policy";
import { findActiveShareLinkSettings } from "./share-links";
import { verifyShareToken } from "./share-tokens";
import { createTtlCache } from "./ttl-cache";

const verifiedStorageShareLinks = createTtlCache<StorageShareLinkClaims>({
  name: "shareLinks.storageClaims",
  hasSecretKeys: true,
  ttlMs: SHARE_LINK_CLAIMS_CACHE_TTL_MS,
  maxEntries: SHARE_LINK_CACHE_MAX_ENTRIES,
});

const rejectedStorageShareLinkTokens = createTtlCache<true>({
  name: "shareLinks.rejectedStorageTokens",
  hasSecretKeys: true,
  ttlMs: SHARE_LINK_CLAIMS_CACHE_TTL_MS,
  maxEntries: SHARE_LINK_CACHE_MAX_ENTRIES,
});

export async function verifyStorageShareLink(
  token: string,
): Promise<StorageShareLinkClaims | null> {
  const cached = verifiedStorageShareLinks.get(token);
  if (cached && cached.expiresAt.getTime() > Date.now()) return cached;
  if (rejectedStorageShareLinkTokens.get(token)) return null;
  const verified = await verifyShareToken(STORAGE_SHARE_LINK_ISSUER, token);
  if (!verified) return null;
  const claims = await loadStorageShareLinkClaims(verified);
  if (claims) verifiedStorageShareLinks.set(token, claims);
  else rejectedStorageShareLinkTokens.set(token, true);
  return claims;
}

export function forgetVerifiedStorageShareLinks(locationGuid: string): void {
  verifiedStorageShareLinks.deleteWhere(
    (token) => verifiedStorageShareLinks.get(token)?.locationGuid === locationGuid,
  );
}

async function loadStorageShareLinkClaims(
  verified: VerifiedShareToken,
): Promise<StorageShareLinkClaims | null> {
  const location = await db.query.storageLocations.findFirst({
    where: (t, { eq, and }) =>
      and(
        eq(t.guid, verified.subjectGuid),
        eq(t.orgId, verified.orgId),
        eq(t.isDeleted, false),
      ),
    columns: { id: true, name: true, shareLinkVersion: true },
  });
  if (!location || location.shareLinkVersion !== verified.version) return null;
  const settings = verified.linkGuid
    ? await findActiveShareLinkSettings(verified.orgId, verified.linkGuid)
    : verified;
  if (!settings) return null;
  const lifetime = await shareLinkLifetime(
    verified.orgId,
    verified.purpose,
    verified.issuedAt,
    verified.expiresAt,
  );
  if (!lifetime) return null;
  return {
    locationGuid: verified.subjectGuid,
    locationId: location.id,
    orgId: verified.orgId,
    locationName: location.name,
    expiresAt: lifetime.expiresAt,
    showsPrices: settings.showsPrices,
    showsScans: settings.showsScans,
    requiresGuestContact: settings.requiresGuestContact,
    requiresGuestAccount: settings.requiresGuestAccount,
    purpose: verified.purpose,
  };
}
