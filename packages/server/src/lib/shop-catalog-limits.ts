import { and, eq, sql } from "drizzle-orm";
import type { Transaction } from "../db";
import { auditLog, shopCatalogs } from "../db/schema";
import {
  HOURLY_CREATION_WINDOW,
  ORG_CREATION_LIMIT_LOCK_PREFIX,
  SHOP_CATALOG_CREATIONS_PER_HOUR,
  SHOP_CATALOG_LINK_RESETS_PER_HOUR,
  SHOP_CATALOGS_PER_ORG_LIMIT,
} from "./constants/org-creation-limits";
import { orgCreationLimitMessage } from "./org-creation-limits";

export function shopCatalogCreationLimitMessage(
  tx: Transaction,
  orgId: string,
): Promise<string | null> {
  return orgCreationLimitMessage(tx, {
    table: shopCatalogs,
    orgIdColumn: shopCatalogs.orgId,
    createdAtColumn: shopCatalogs.createdAt,
    liveRowCondition: sql`${shopCatalogs.isDeleted} = false`,
    lockName: "shop-catalogs",
    orgId,
    maxLiveRows: SHOP_CATALOGS_PER_ORG_LIMIT,
    maxRowsCreatedPerWindow: SHOP_CATALOG_CREATIONS_PER_HOUR,
    creationWindow: HOURLY_CREATION_WINDOW,
    pluralEntityName: "shop catalogs",
  });
}

export async function shopCatalogLinkResetLimitMessage(
  tx: Transaction,
  orgId: string,
): Promise<string | null> {
  await tx.execute(
    sql`SELECT pg_advisory_xact_lock(hashtext(${`${ORG_CREATION_LIMIT_LOCK_PREFIX}shop-catalog-link-resets:${orgId}`}))`,
  );
  const [{ linkResetsThisHour }] = await tx
    .select({
      linkResetsThisHour: sql<number>`count(*)`.mapWith(Number),
    })
    .from(auditLog)
    .where(
      and(
        eq(auditLog.orgId, orgId),
        eq(auditLog.action, "catalog.updated"),
        sql`${auditLog.createdAt} > now() - ${HOURLY_CREATION_WINDOW}::interval`,
        sql`${auditLog.details} ->> 'linkReset' = 'true'`,
      ),
    );
  if (linkResetsThisHour < SHOP_CATALOG_LINK_RESETS_PER_HOUR) return null;
  return `Up to ${SHOP_CATALOG_LINK_RESETS_PER_HOUR} shop catalog links can be reset per hour. Try again later.`;
}
