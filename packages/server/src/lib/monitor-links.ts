import { db } from "../db";
import { MONITOR_LINK_ISSUER } from "./constants/auth";
import type { MonitorLinkClaims } from "./interfaces/monitor-links";
import type { VerifiedShareToken } from "./interfaces/share-tokens";
import {
  SHARE_LINK_CACHE_MAX_ENTRIES,
  SHARE_LINK_CLAIMS_CACHE_TTL_MS,
} from "./constants/api-keys";
import { shareLinkLifetime } from "./share-link-policy";
import { findActiveShareLinkSettings } from "./share-links";
import { verifyShareToken } from "./share-tokens";
import { createTtlCache } from "./ttl-cache";

const verifiedMonitorLinks = createTtlCache<MonitorLinkClaims>({
  name: "shareLinks.monitorClaims",
  hasSecretKeys: true,
  ttlMs: SHARE_LINK_CLAIMS_CACHE_TTL_MS,
  maxEntries: SHARE_LINK_CACHE_MAX_ENTRIES,
});

const rejectedMonitorLinkTokens = createTtlCache<true>({
  name: "shareLinks.rejectedMonitorTokens",
  hasSecretKeys: true,
  ttlMs: SHARE_LINK_CLAIMS_CACHE_TTL_MS,
  maxEntries: SHARE_LINK_CACHE_MAX_ENTRIES,
});

const openStreams = new Map<string, Set<() => void>>();

export async function verifyMonitorLink(
  token: string,
): Promise<MonitorLinkClaims | null> {
  const cached = verifiedMonitorLinks.get(token);
  if (cached && cached.expiresAt.getTime() > Date.now()) return cached;
  if (rejectedMonitorLinkTokens.get(token)) return null;
  const verified = await verifyShareToken(MONITOR_LINK_ISSUER, token);
  if (!verified) return null;
  const claims = await loadMonitorLinkClaims(verified);
  if (claims) verifiedMonitorLinks.set(token, claims);
  else rejectedMonitorLinkTokens.set(token, true);
  return claims;
}

export function forgetVerifiedMonitorLinks(collectionGuid: string): void {
  verifiedMonitorLinks.deleteWhere(
    (token) => verifiedMonitorLinks.get(token)?.collectionGuid === collectionGuid,
  );
}

async function loadMonitorLinkClaims(
  verified: VerifiedShareToken,
): Promise<MonitorLinkClaims | null> {
  const collection = await db.query.collections.findFirst({
    where: (t, { eq, and }) =>
      and(
        eq(t.guid, verified.subjectGuid),
        eq(t.orgId, verified.orgId),
        eq(t.isDeleted, false),
      ),
    columns: { id: true, name: true, monitorLinkVersion: true },
  });
  if (!collection || collection.monitorLinkVersion !== verified.version) {
    return null;
  }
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
    collectionGuid: verified.subjectGuid,
    linkGuid: verified.linkGuid,
    collectionId: collection.id,
    orgId: verified.orgId,
    collectionName: collection.name,
    expiresAt: lifetime.expiresAt,
    showsPrices: settings.showsPrices,
    showsScans: settings.showsScans,
    showsStats: settings.showsStats,
    requiresGuestContact: settings.requiresGuestContact,
    requiresGuestAccount: settings.requiresGuestAccount,
    purpose: verified.purpose,
  };
}

export function trackMonitorLinkStream(
  collectionGuid: string,
  close: () => void,
): () => void {
  let closers = openStreams.get(collectionGuid);
  if (!closers) {
    closers = new Set();
    openStreams.set(collectionGuid, closers);
  }
  closers.add(close);
  return () => {
    closers!.delete(close);
    if (closers!.size === 0) openStreams.delete(collectionGuid);
  };
}

export function closeMonitorLinkStreams(collectionGuid: string): void {
  const closers = openStreams.get(collectionGuid);
  if (!closers) return;
  for (const close of Array.from(closers)) close();
}
