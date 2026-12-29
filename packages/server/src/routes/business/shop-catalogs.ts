import {
  DEFAULT_SHARE_LINK_SHOWS_SCANS,
  SHOP_LOGO_THEMES,
  SHOP_LOGO_UPLOAD_FIELD,
  SHOP_PHOTO_MAX_UPLOAD_BYTES,
  SHOP_PHOTO_MIME_TYPES,
  SHOP_PHOTO_UPLOAD_FIELD,
  shopCatalogPath,
  shopCatalogRequestSchema,
  type ShopCatalog,
  type ShopCatalogInput,
  type ShopLogos,
  type ShopLogoTheme,
  type ShopPhoto,
} from "@magic-vault/shared";
import { and, asc, eq, sql } from "drizzle-orm";
import { Hono, type Context } from "hono";
import type { Transaction } from "../../db";
import {
  collections,
  orgSettings,
  shopCatalogs,
  storageLocations,
} from "../../db/schema";
import { logActivity } from "../../lib/activity-log";
import {
  BUSINESS_FORBIDDEN_RESULT,
  BUSINESS_UPGRADE_REQUIRED_RESULT,
  SHOP_CATALOG_INVALID_MESSAGE,
  SHOP_CATALOG_NOT_FOUND_MESSAGE,
  SHOP_CATALOG_SOURCES_INVALID_MESSAGE,
  SHOP_LOGO_NOT_FOUND_MESSAGE,
  SHOP_PHOTO_MISSING_MESSAGE,
  SHOP_PHOTO_TOO_LARGE_MESSAGE,
  SHOP_PHOTO_TYPE_MESSAGE,
  SHOP_PHOTO_UNREADABLE_MESSAGE,
} from "../../lib/constants/business";
import { deleteObjects } from "../../lib/object-storage";
import {
  shopCatalogCreationLimitMessage,
  shopCatalogLinkResetLimitMessage,
} from "../../lib/shop-catalog-limits";
import {
  loadStoredShopLogos,
  normalizeShopLogo,
  resolveShopLogos,
  saveShopLogo,
  storeShopLogo,
} from "../../lib/shop-logos";
import {
  loadShopPhotoRow,
  normalizeShopPhoto,
  resolveShopPhotoUrl,
  storeShopPhoto,
} from "../../lib/shop-photo";
import {
  forgetShopCatalogLinks,
  forgetShopCatalogReadsForOrg,
  loadShopCatalogSources,
  shopCatalogLinkToken,
  toShopCatalogSources,
} from "../../lib/shop-catalogs";
import { generateShortLinkCode } from "../../lib/short-link-codes";
import { shopCatalogShortTarget } from "../../lib/short-links";
import {
  loadOrgPublicOrigin,
  loadOrgPublicSite,
  orgShopCatalogPublicUrl,
} from "../../lib/org-domains";
import { deleteShortLinksAfterCommit, registerShortLinksAfterCommit } from "../../lib/short-link-changes";
import { uuidArraySql } from "../../lib/sql-arrays";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { afterTransactionCommit } from "../../db/after-commit";
import type { AuditRecorder } from "../../lib/interfaces/audit";
import type { StoredShopLogo } from "../../lib/interfaces/shop-catalogs";
import { canChooseShortLinkDomain, configuredShortLinkBaseUrl } from "../../lib/short-link-domains";
import {
  isPlatformStaff,
  rejectAccountChangesWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { businessQuery, notFound, readJson } from "./shared";
import type { ShopCatalogFeatureSwitches } from "../../lib/interfaces/shop-catalogs";

type ShopCatalogRow = typeof shopCatalogs.$inferSelect;

async function kioskCatalogsEnabled(c: Context<AppEnv>): Promise<boolean> {
  return isFeatureEnabled("kioskCatalogs", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}

async function catalogTradeOffersEnabled(c: Context<AppEnv>): Promise<boolean> {
  return isFeatureEnabled("catalogTradeOffers", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}

async function catalogFeatureSwitches(c: Context<AppEnv>): Promise<ShopCatalogFeatureSwitches> {
  const [includesKiosk, includesTradeOffers] = await Promise.all([
    kioskCatalogsEnabled(c),
    catalogTradeOffersEnabled(c),
  ]);
  const includesShortDomain = canChooseShortLinkDomain({
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
  const includesReservationPolicy = isFeatureEnabled("catalogReservationPolicy", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
  return { includesKiosk, includesTradeOffers, includesShortDomain, includesReservationPolicy };
}

async function toShopCatalog(
  tx: Transaction,
  row: ShopCatalogRow,
  { includesKiosk, includesTradeOffers, includesShortDomain, includesReservationPolicy }: ShopCatalogFeatureSwitches,
): Promise<ShopCatalog> {
  const sources = await loadShopCatalogSources(
    tx,
    row.orgId,
    row.collectionIds,
    row.storageLocationIds,
  );
  const linkToken = await shopCatalogLinkToken(row.guid, row.orgId, row.shareLinkVersion);
  return {
    guid: row.guid,
    name: row.name,
    showsPrices: row.showsPrices,
    showsScans: row.showsScans,
    isPublic: row.isPublic,
    allowsReservations: row.allowsReservations,
    reservationsRequireAccount: row.reservationsRequireAccount,
    ...(includesTradeOffers ? { acceptsTradeOffers: row.acceptsTradeOffers } : {}),
    ...(includesKiosk ? { isKiosk: row.isKiosk } : {}),
    reservationHoldDays: row.reservationHoldDays,
    ...(includesReservationPolicy ? { reservationPolicy: row.reservationPolicy } : {}),
    collections: toShopCatalogSources(sources.collections),
    storageLocations: toShopCatalogSources(sources.storageLocations),
    linkToken,
    shortCode: row.shortCode,
    shortUrl: orgShopCatalogPublicUrl(
      await loadOrgPublicSite(tx, row.orgId),
      row.id,
      row.shortCode,
      shopCatalogPath(row.guid, row.isPublic ? null : linkToken),
      row.shortDomain,
    ),
    ...(includesShortDomain ? { shortDomain: configuredShortLinkBaseUrl(row.shortDomain) } : {}),
    createdAt: row.createdAt.toISOString(),
  };
}

async function resolveSourceIds(
  tx: Transaction,
  orgId: string,
  input: ShopCatalogInput,
): Promise<{ collectionIds: number[]; storageLocationIds: number[] } | null> {
  const collectionGuids = [...new Set(input.collectionGuids)];
  const storageLocationGuids = [...new Set(input.storageLocationGuids)];
  const collectionRows =
    collectionGuids.length === 0
      ? []
      : await tx
          .select({ id: collections.id })
          .from(collections)
          .where(
            and(
              eq(collections.orgId, orgId),
              eq(collections.isDeleted, false),
              sql`${collections.guid} = ANY(${uuidArraySql(collectionGuids)})`,
            ),
          );
  const locationRows =
    storageLocationGuids.length === 0
      ? []
      : await tx
          .select({ id: storageLocations.id })
          .from(storageLocations)
          .where(
            and(
              eq(storageLocations.orgId, orgId),
              eq(storageLocations.isDeleted, false),
              sql`${storageLocations.guid} = ANY(${uuidArraySql(storageLocationGuids)})`,
            ),
          );
  if (
    collectionRows.length !== collectionGuids.length ||
    locationRows.length !== storageLocationGuids.length
  ) {
    return null;
  }
  return {
    collectionIds: collectionRows.map((row) => row.id),
    storageLocationIds: locationRows.map((row) => row.id),
  };
}

function findShopCatalog(tx: Transaction, orgId: string, guid: string) {
  return tx.query.shopCatalogs.findFirst({
    where: (t, { eq, and }) =>
      and(eq(t.guid, guid), eq(t.orgId, orgId), eq(t.isDeleted, false)),
  });
}

async function saveShopPhotoRow(
  tx: Transaction,
  orgId: string,
  values: { shopPhotoKey: string | null; shopPhotoDataUrl: string | null },
): Promise<string | null> {
  const previous = await loadShopPhotoRow(tx, orgId);
  await tx
    .insert(orgSettings)
    .values({ orgId, ...values })
    .onConflictDoUpdate({
      target: [orgSettings.orgId],
      set: { ...values, updatedAt: new Date() },
    });
  return previous?.shopPhotoKey ?? null;
}

async function usesShopLogos(c: Context<AppEnv>): Promise<boolean> {
  return isFeatureEnabled("shopLogos", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}

async function replaceShopLogo(
  tx: Transaction,
  audit: AuditRecorder,
  theme: ShopLogoTheme,
  logo: StoredShopLogo,
): Promise<ShopLogos> {
  const { orgId } = audit.actor;
  const previous = await loadStoredShopLogos(tx, orgId);
  await saveShopLogo(tx, orgId, theme, logo);
  await logActivity(audit, {
    action: "shopLogo.updated",
    details: { theme, isRemoved: !logo.key && !logo.dataUrl },
  });
  const previousKey = previous[theme].key;
  if (previousKey) afterTransactionCommit(tx, () => deleteObjects([previousKey]));
  return resolveShopLogos({ ...previous, [theme]: logo });
}

export const shopCatalogsRoute = new Hono<AppEnv>()
  .get("/shop-logos", requireAuth, requireOrg, async (c) => {
    if (!(await usesShopLogos(c))) {
      return c.json({ success: false, message: SHOP_LOGO_NOT_FOUND_MESSAGE }, 404);
    }
    return businessQuery(c, async (tx) => ({
      success: true,
      data: await resolveShopLogos(await loadStoredShopLogos(tx, c.get("orgId"))),
    }));
  })
  .post("/shop-logos/:theme", requireAuth, requireOrg, async (c) => {
    const theme = SHOP_LOGO_THEMES.find((option) => option === c.req.param("theme"));
    if (!theme || !(await usesShopLogos(c))) {
      return c.json({ success: false, message: SHOP_LOGO_NOT_FOUND_MESSAGE }, 404);
    }
    const file = (await c.req.parseBody())[SHOP_LOGO_UPLOAD_FIELD];
    if (!(file instanceof File)) {
      return c.json({ success: false, message: SHOP_PHOTO_MISSING_MESSAGE });
    }
    if (!SHOP_PHOTO_MIME_TYPES.includes(file.type)) {
      return c.json({ success: false, message: SHOP_PHOTO_TYPE_MESSAGE });
    }
    if (file.size > SHOP_PHOTO_MAX_UPLOAD_BYTES) {
      return c.json({ success: false, message: SHOP_PHOTO_TOO_LARGE_MESSAGE });
    }
    let logo: Buffer;
    try {
      logo = await normalizeShopLogo(Buffer.from(await file.arrayBuffer()));
    } catch {
      return c.json({ success: false, message: SHOP_PHOTO_UNREADABLE_MESSAGE });
    }
    const orgId = c.get("orgId");
    const result = await businessQuery(c, async (tx, access, audit) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canManageCatalogs) return BUSINESS_FORBIDDEN_RESULT;
      const stored = await storeShopLogo(orgId, theme, logo);
      return { success: true, data: await replaceShopLogo(tx, audit, theme, stored) };
    });
    forgetShopCatalogReadsForOrg(orgId);
    return result;
  })
  .delete("/shop-logos/:theme", requireAuth, requireOrg, async (c) => {
    const theme = SHOP_LOGO_THEMES.find((option) => option === c.req.param("theme"));
    if (!theme || !(await usesShopLogos(c))) {
      return c.json({ success: false, message: SHOP_LOGO_NOT_FOUND_MESSAGE }, 404);
    }
    const orgId = c.get("orgId");
    const result = await businessQuery(c, async (tx, access, audit) => {
      if (!access.canManageCatalogs) return BUSINESS_FORBIDDEN_RESULT;
      return {
        success: true,
        data: await replaceShopLogo(tx, audit, theme, { key: null, dataUrl: null }),
      };
    });
    forgetShopCatalogReadsForOrg(orgId);
    return result;
  })
  .get("/shop-photo", requireAuth, requireOrg, (c) =>
    businessQuery(c, async (tx, access, audit) => {
      const data: ShopPhoto = {
        url: await resolveShopPhotoUrl(await loadShopPhotoRow(tx, c.get("orgId"))),
      };
      return { success: true, data };
    }),
  )
  .post("/shop-photo", requireAuth, requireOrg, async (c) => {
    const body = await c.req.parseBody();
    const file = body[SHOP_PHOTO_UPLOAD_FIELD];
    if (!(file instanceof File)) {
      return c.json({ success: false, message: SHOP_PHOTO_MISSING_MESSAGE });
    }
    if (!SHOP_PHOTO_MIME_TYPES.includes(file.type)) {
      return c.json({ success: false, message: SHOP_PHOTO_TYPE_MESSAGE });
    }
    if (file.size > SHOP_PHOTO_MAX_UPLOAD_BYTES) {
      return c.json({ success: false, message: SHOP_PHOTO_TOO_LARGE_MESSAGE });
    }
    let photo: Buffer;
    try {
      photo = await normalizeShopPhoto(Buffer.from(await file.arrayBuffer()));
    } catch {
      return c.json({ success: false, message: SHOP_PHOTO_UNREADABLE_MESSAGE });
    }
    const orgId = c.get("orgId");
    let storedKey: string | null = null;
    const result = await businessQuery(c, async (tx, access, audit) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canManageCatalogs) return BUSINESS_FORBIDDEN_RESULT;
      const stored = await storeShopPhoto(orgId, photo);
      storedKey = stored.shopPhotoKey;
      const previousKey = await saveShopPhotoRow(tx, orgId, stored);
      if (previousKey) deleteObjects([previousKey]);
      const data: ShopPhoto = { url: await resolveShopPhotoUrl(stored) };
      return { success: true, data };
    });
    if (result.status !== 200 && storedKey) deleteObjects([storedKey]);
    forgetShopCatalogReadsForOrg(orgId);
    return result;
  })
  .delete("/shop-photo", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const result = await businessQuery(c, async (tx, access, audit) => {
      if (!access.canManageCatalogs) return BUSINESS_FORBIDDEN_RESULT;
      const previousKey = await saveShopPhotoRow(tx, orgId, {
        shopPhotoKey: null,
        shopPhotoDataUrl: null,
      });
      if (previousKey) deleteObjects([previousKey]);
      const data: ShopPhoto = { url: null };
      return { success: true, data };
    });
    forgetShopCatalogReadsForOrg(orgId);
    return result;
  })
  .get("/shop-catalogs", requireAuth, requireOrg, async (c) => {
    const switches = await catalogFeatureSwitches(c);
    return businessQuery(c, async (tx, access, audit) => {
      if (!access.canManageCatalogs) return BUSINESS_FORBIDDEN_RESULT;
      const rows = await tx
        .select()
        .from(shopCatalogs)
        .where(
          and(
            eq(shopCatalogs.orgId, c.get("orgId")),
            eq(shopCatalogs.isDeleted, false),
          ),
        )
        .orderBy(asc(shopCatalogs.name), asc(shopCatalogs.id));
      const data: ShopCatalog[] = [];
      for (const row of rows) data.push(await toShopCatalog(tx, row, switches));
      return { success: true, data };
    });
  })
  .post("/shop-catalogs", requireAuth, rejectAccountChangesWhileImpersonating, requireOrg, async (c) => {
    const input = shopCatalogRequestSchema.safeParse(await readJson(c));
    if (!input.success) {
      return c.json({ success: false, message: SHOP_CATALOG_INVALID_MESSAGE }, 400);
    }
    const switches = await catalogFeatureSwitches(c);
    return businessQuery(c, async (tx, access, audit) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canManageCatalogs) return BUSINESS_FORBIDDEN_RESULT;
      const orgId = c.get("orgId");
      const creationLimitMessage = await shopCatalogCreationLimitMessage(tx, orgId);
      if (creationLimitMessage) return { success: false, message: creationLimitMessage };
      const sourceIds = await resolveSourceIds(tx, orgId, input.data);
      if (!sourceIds) {
        return { success: false, message: SHOP_CATALOG_SOURCES_INVALID_MESSAGE };
      }
      const [created] = await tx
        .insert(shopCatalogs)
        .values({
          orgId,
          name: input.data.name,
          showsPrices: input.data.showsPrices,
          showsScans: input.data.showsScans ?? DEFAULT_SHARE_LINK_SHOWS_SCANS,
          isPublic: input.data.isPublic,
          allowsReservations: input.data.allowsReservations,
          reservationsRequireAccount: input.data.reservationsRequireAccount,
          acceptsTradeOffers: switches.includesTradeOffers && (input.data.acceptsTradeOffers ?? false),
          isKiosk: switches.includesKiosk && (input.data.isKiosk ?? false),
          reservationHoldDays: input.data.reservationHoldDays,
          reservationPolicy: switches.includesReservationPolicy ? input.data.reservationPolicy : undefined,
          ...sourceIds,
          shortCode: generateShortLinkCode(),
          shortDomain: switches.includesShortDomain
            ? configuredShortLinkBaseUrl(input.data.shortDomain)
            : null,
        })
        .returning();
      registerShortLinksAfterCommit(tx, [
        await shopCatalogShortTarget(created, await loadOrgPublicOrigin(tx, orgId)),
      ]);
      await logActivity(audit, {
        action: "catalog.created",
        summary: created.name,
        details: { catalogGuid: created.guid },
      });
      return { success: true, data: await toShopCatalog(tx, created, switches) };
    });
  })
  .put("/shop-catalogs/:guid", requireAuth, requireOrg, async (c) => {
    const input = shopCatalogRequestSchema.safeParse(await readJson(c));
    if (!input.success) {
      return c.json({ success: false, message: SHOP_CATALOG_INVALID_MESSAGE }, 400);
    }
    const guid = c.req.param("guid");
    const switches = await catalogFeatureSwitches(c);
    const result = await businessQuery(c, async (tx, access, audit) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canManageCatalogs) return BUSINESS_FORBIDDEN_RESULT;
      const orgId = c.get("orgId");
      const existing = await findShopCatalog(tx, orgId, guid);
      if (!existing) return notFound(SHOP_CATALOG_NOT_FOUND_MESSAGE);
      const sourceIds = await resolveSourceIds(tx, orgId, input.data);
      if (!sourceIds) {
        return { success: false, message: SHOP_CATALOG_SOURCES_INVALID_MESSAGE };
      }
      const [updated] = await tx
        .update(shopCatalogs)
        .set({
          name: input.data.name,
          showsPrices: input.data.showsPrices,
          showsScans: input.data.showsScans ?? existing.showsScans,
          isPublic: input.data.isPublic,
          allowsReservations: input.data.allowsReservations ?? existing.allowsReservations,
          reservationsRequireAccount:
            input.data.reservationsRequireAccount ?? existing.reservationsRequireAccount,
          acceptsTradeOffers: switches.includesTradeOffers
            ? (input.data.acceptsTradeOffers ?? existing.acceptsTradeOffers)
            : existing.acceptsTradeOffers,
          isKiosk: switches.includesKiosk ? (input.data.isKiosk ?? existing.isKiosk) : existing.isKiosk,
          reservationHoldDays: input.data.reservationHoldDays ?? existing.reservationHoldDays,
          reservationPolicy: switches.includesReservationPolicy
            ? (input.data.reservationPolicy ?? existing.reservationPolicy)
            : existing.reservationPolicy,
          shortDomain:
            switches.includesShortDomain && input.data.shortDomain !== undefined
              ? configuredShortLinkBaseUrl(input.data.shortDomain)
              : existing.shortDomain,
          ...sourceIds,
          updatedAt: new Date(),
        })
        .where(eq(shopCatalogs.id, existing.id))
        .returning();
      if (updated.isPublic !== existing.isPublic) {
        registerShortLinksAfterCommit(tx, [
          await shopCatalogShortTarget(updated, await loadOrgPublicOrigin(tx, orgId)),
        ]);
      }
      await logActivity(audit, {
        action: "catalog.updated",
        summary: updated.name,
        details: { catalogGuid: updated.guid },
      });
      return { success: true, data: await toShopCatalog(tx, updated, switches) };
    });
    forgetShopCatalogLinks(guid);
    return result;
  })
  .post("/shop-catalogs/:guid/reset-link", requireAuth, rejectAccountChangesWhileImpersonating, requireOrg, async (c) => {
    const guid = c.req.param("guid");
    const switches = await catalogFeatureSwitches(c);
    const result = await businessQuery(c, async (tx, access, audit) => {
      if (!access.canManageCatalogs) return BUSINESS_FORBIDDEN_RESULT;
      const orgId = c.get("orgId");
      const existing = await findShopCatalog(tx, orgId, guid);
      if (!existing) return notFound(SHOP_CATALOG_NOT_FOUND_MESSAGE);
      const linkResetLimitMessage = await shopCatalogLinkResetLimitMessage(tx, orgId);
      if (linkResetLimitMessage) return { success: false, message: linkResetLimitMessage };
      const [updated] = await tx
        .update(shopCatalogs)
        .set({
          shareLinkVersion: sql`${shopCatalogs.shareLinkVersion} + 1`,
          shortCode: generateShortLinkCode(),
          updatedAt: new Date(),
        })
        .where(eq(shopCatalogs.id, existing.id))
        .returning();
      deleteShortLinksAfterCommit(tx, [existing.shortCode]);
      registerShortLinksAfterCommit(tx, [
        await shopCatalogShortTarget(updated, await loadOrgPublicOrigin(tx, orgId)),
      ]);
      await logActivity(audit, {
        action: "catalog.updated",
        summary: updated.name,
        details: { catalogGuid: updated.guid, linkReset: true },
      });
      return { success: true, data: await toShopCatalog(tx, updated, switches) };
    });
    forgetShopCatalogLinks(guid);
    return result;
  })
  .delete("/shop-catalogs/:guid", requireAuth, requireOrg, async (c) => {
    const guid = c.req.param("guid");
    const result = await businessQuery(c, async (tx, access, audit) => {
      if (!access.canManageCatalogs) return BUSINESS_FORBIDDEN_RESULT;
      const orgId = c.get("orgId");
      const existing = await findShopCatalog(tx, orgId, guid);
      if (!existing) return notFound(SHOP_CATALOG_NOT_FOUND_MESSAGE);
      await tx
        .update(shopCatalogs)
        .set({ isDeleted: true, updatedAt: new Date() })
        .where(eq(shopCatalogs.id, existing.id));
      deleteShortLinksAfterCommit(tx, [existing.shortCode]);
      await logActivity(audit, {
        action: "catalog.deleted",
        summary: existing.name,
        details: { catalogGuid: existing.guid },
      });
      return { success: true, data: null };
    });
    forgetShopCatalogLinks(guid);
    return result;
  });
