import {
  CARD_PRICE_CHANGE_SOURCES,
  CARD_PRICE_CHANGES_PAGE_SIZE,
  type CardPriceChangePage,
  type CardPriceChangeSource,
} from "@magic-vault/shared";
import { and, desc, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { auditLog, collectionCards, collections } from "../../db/schema";
import { CARD_SELL_PRICE_CHANGED_ACTION } from "../../lib/constants/audit";
import type { CardPriceChangeDetails } from "../../lib/interfaces/card-price-changes";
import {
  BUSINESS_FORBIDDEN_RESULT,
  BUSINESS_UPGRADE_REQUIRED_RESULT,
  PRICE_CHANGE_HISTORY_DISABLED_RESULT,
} from "../../lib/constants/business";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { containsLikePattern } from "../../lib/sql-like";
import {
  getUserDisplayName,
  isPlatformStaff,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { businessQuery } from "./shared";

function auditPrice(value: unknown): number | null {
  const price = (value as { price?: unknown } | null)?.price;
  return typeof price === "number" ? price : null;
}

export const priceChangesRoute = new Hono<AppEnv>().get(
  "/price-changes",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    if (
      !isFeatureEnabled("priceChangeHistory", {
        orgId,
        isStaff: await isPlatformStaff(c.get("userId")),
      })
    ) {
      return c.json(PRICE_CHANGE_HISTORY_DISABLED_RESULT);
    }
    const page = Math.max(Number.parseInt(c.req.query("page") ?? "", 10) || 1, 1);
    const sourceParam = c.req.query("source");
    const source = CARD_PRICE_CHANGE_SOURCES.find((candidate) => candidate === sourceParam) ?? null;
    const search = (c.req.query("search") ?? "").trim();
    return businessQuery(c, async (tx, access, audit) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canViewPriceReviews) return BUSINESS_FORBIDDEN_RESULT;
      const where = and(
        eq(auditLog.orgId, orgId),
        eq(auditLog.action, CARD_SELL_PRICE_CHANGED_ACTION),
        source ? sql`${auditLog.details} ->> 'source' = ${source}` : undefined,
        search
          ? sql`${auditLog.details} ->> 'cardName' ILIKE ${containsLikePattern(search)}`
          : undefined,
      );
      const [count] = await tx
        .select({ total: sql<number>`count(*)::int` })
        .from(auditLog)
        .where(where);
      const rows = await tx
        .select({
          change: auditLog,
          currentScanGuid: collectionCards.guid,
          collectionGuid: collections.guid,
        })
        .from(auditLog)
        .leftJoin(
          collectionCards,
          and(
            sql`${collectionCards.id} = ${auditLog.entityId}::int`,
            eq(collectionCards.orgId, orgId),
          ),
        )
        .leftJoin(
          collections,
          and(eq(collections.id, collectionCards.collectionId), eq(collections.isDeleted, false)),
        )
        .where(where)
        .orderBy(desc(auditLog.createdAt), desc(auditLog.id))
        .limit(CARD_PRICE_CHANGES_PAGE_SIZE)
        .offset((page - 1) * CARD_PRICE_CHANGES_PAGE_SIZE);
      const entries = await Promise.all(
        rows.map(async ({ change, currentScanGuid, collectionGuid }) => {
          const details = change.details as CardPriceChangeDetails;
          return {
            id: change.id,
            changedAt: change.createdAt.toISOString(),
            scanId: collectionGuid ? currentScanGuid : null,
            collectionGuid,
            cardName: details.cardName,
            setCode: details.setCode,
            collectorNumber: details.collectorNumber,
            isFoil: details.isFoil,
            condition: details.condition,
            previousPrice: auditPrice(change.before),
            nextPrice: auditPrice(change.after),
            currency: details.currency,
            source: details.source as CardPriceChangeSource,
            ruleId: details.ruleId,
            ruleName: details.ruleName,
            userName: change.actorUserId ? await getUserDisplayName(change.actorUserId) : null,
          };
        }),
      );
      const data: CardPriceChangePage = {
        entries,
        total: Number(count?.total ?? 0),
        page,
        pageSize: CARD_PRICE_CHANGES_PAGE_SIZE,
      };
      return { success: true, data };
    });
  },
);
