import { shopCatalogPath, type ShortenerLink } from "@magic-vault/shared";
import { and, eq, gt, isNotNull, isNull, sql } from "drizzle-orm";
import { db } from "../db";
import { registerMapCache } from "./cache-registry";
import { shareLinks, shopCatalogs, storageLocations } from "../db/schema";
import {
  SHORT_LINK_STARTUP_SYNC_ATTEMPTS,
  SHORT_LINK_STARTUP_SYNC_RETRY_MS,
} from "./constants/short-links";
import type { ShopCatalogShortTargetRow } from "./interfaces/short-links";
import { loadOrgPublicOrigin } from "./org-domains";
import { loadPublishedOrgProfileHandles, orgProfileShortTarget } from "./org-profiles";
import { findPublicShareLinkSignedPath, shareLinkShortTarget } from "./share-links";
import { shopCatalogLinkToken } from "./shop-catalogs";
import {
  releaseLabelLinksOfDeletedStorageLocations,
  storageLabelShortTarget,
} from "./storage-label-links";
import {
  findShortLinkTargetPath,
  registerShortLinks,
  shortLinksEnabled,
} from "./shortener-client";

const registeredOrgOrigins = new Map<string, string | null>();
registerMapCache("shortLinks.registeredOrgOrigins", registeredOrgOrigins);

export async function shopCatalogShortTarget(
  catalog: ShopCatalogShortTargetRow,
  targetOrigin: string | null,
): Promise<ShortenerLink> {
  const token = catalog.isPublic
    ? null
    : await shopCatalogLinkToken(catalog.guid, catalog.orgId, catalog.shareLinkVersion);
  return {
    code: catalog.shortCode,
    targetPath: shopCatalogPath(catalog.guid, token),
    targetOrigin,
    expiresAt: null,
  };
}

export async function resolveShortLinkPath(shortCode: string): Promise<string | null> {
  return (await findPublicShareLinkSignedPath(shortCode)) ?? findShortLinkTargetPath(shortCode);
}

async function loadOrgTargetOrigins(orgIds: string[]): Promise<Map<string, string | null>> {
  const origins = new Map<string, string | null>();
  await db.transaction(async (tx) => {
    for (const orgId of new Set(orgIds)) origins.set(orgId, await loadOrgPublicOrigin(tx, orgId));
  });
  return origins;
}

async function loadLiveShortTargets(orgId?: string): Promise<ShortenerLink[]> {
  const liveShareLinks = await db
    .select()
    .from(shareLinks)
    .where(
      and(
        isNull(shareLinks.revokedAt),
        gt(shareLinks.expiresAt, sql`now()`),
        orgId ? eq(shareLinks.orgId, orgId) : undefined,
      ),
    );
  const liveCatalogs = await db
    .select({
      guid: shopCatalogs.guid,
      orgId: shopCatalogs.orgId,
      isPublic: shopCatalogs.isPublic,
      shareLinkVersion: shopCatalogs.shareLinkVersion,
      shortCode: shopCatalogs.shortCode,
    })
    .from(shopCatalogs)
    .where(and(eq(shopCatalogs.isDeleted, false), orgId ? eq(shopCatalogs.orgId, orgId) : undefined));
  const storageLabels = await db
    .select({
      guid: storageLocations.guid,
      orgId: storageLocations.orgId,
      labelShortCode: storageLocations.labelShortCode,
    })
    .from(storageLocations)
    .where(
      and(
        eq(storageLocations.isDeleted, false),
        isNotNull(storageLocations.labelShortCode),
        orgId ? eq(storageLocations.orgId, orgId) : undefined,
      ),
    );
  const profiles = await loadPublishedOrgProfileHandles(orgId);
  const origins = await loadOrgTargetOrigins([
    ...liveShareLinks.map((link) => link.orgId),
    ...liveCatalogs.map((catalog) => catalog.orgId),
    ...profiles.map((profile) => profile.orgId),
    ...(orgId ? [orgId] : []),
  ]);
  for (const [originOrgId, origin] of origins) registeredOrgOrigins.set(originOrgId, origin);
  const originOf = (linkOrgId: string) => origins.get(linkOrgId) ?? null;
  return [
    ...(await Promise.all(
      liveShareLinks.map((link) => shareLinkShortTarget(link, originOf(link.orgId))),
    )),
    ...(await Promise.all(
      liveCatalogs.map((catalog) => shopCatalogShortTarget(catalog, originOf(catalog.orgId))),
    )),
    ...storageLabels.map((location) =>
      storageLabelShortTarget({
        ...location,
        guid: location.guid!,
        labelShortCode: location.labelShortCode!,
      }),
    ),
    ...profiles.map((profile) => orgProfileShortTarget(profile.handle, originOf(profile.orgId))),
  ];
}

async function syncOrgShortLinks(orgId: string): Promise<void> {
  const origin = await db.transaction((tx) => loadOrgPublicOrigin(tx, orgId));
  if (registeredOrgOrigins.has(orgId) && registeredOrgOrigins.get(orgId) === origin) return;
  const targets = await loadLiveShortTargets(orgId);
  await registerShortLinks(targets);
  console.log(`[short-links] Registered ${targets.length} short links for an organization whose public origin changed.`);
}

export function syncOrgShortLinksInBackground(orgId: string): void {
  if (!shortLinksEnabled()) return;
  void syncOrgShortLinks(orgId).catch((error) => {
    registeredOrgOrigins.delete(orgId);
    console.error("[short-links] Re-registering an organization's short links failed:", error);
  });
}

export function startShortLinkStartupSync(): void {
  if (!shortLinksEnabled()) return;
  void (async () => {
    const targets = await loadLiveShortTargets();
    for (let attempt = 1; attempt <= SHORT_LINK_STARTUP_SYNC_ATTEMPTS; attempt++) {
      try {
        const releasedLabelLinks = await releaseLabelLinksOfDeletedStorageLocations();
        if (releasedLabelLinks > 0) {
          console.log(`[short-links] Deleted ${releasedLabelLinks} label links of deleted storage locations.`);
        }
        await registerShortLinks(targets);
        console.log(`[short-links] Registered ${targets.length} short links with the shortener.`);
        return;
      } catch (error) {
        console.warn(`[short-links] Shortener not ready (attempt ${attempt}):`, error);
        await new Promise((resolve) => setTimeout(resolve, SHORT_LINK_STARTUP_SYNC_RETRY_MS));
      }
    }
    console.error("[short-links] Gave up registering short links with the shortener.");
  })().catch((error) => console.error("[short-links] Startup sync failed:", error));
}
