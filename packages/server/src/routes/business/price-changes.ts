import {
  CARD_PRICE_CHANGE_SOURCES,
  CARD_PRICE_CHANGES_PAGE_SIZE,
  type CardPriceChangePage,
  type CardPriceChangeSource,
} from "@magic-vault/shared";
import { and, desc, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { cardPriceChanges, collectionCards, collections } from "../../db/schema";
import {
  BUSINESS_FORBIDDEN_RESULT,
  BUSINESS_UPGRADE_REQUIRED_RESULT,
  PRICE_CHANGE_HISTORY_DISABLED_RESULT,
} from "../../lib/constants/business";
import { isFeatureEnabled } from "../../lib/feature-flags";
import {
  getUserDisplayName,
  isPlatformStaff,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { businessQuery } from "./shared";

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
    return businessQuery(c, async (tx, access) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canViewActivity) return BUSINESS_FORBIDDEN_RESULT;
      const where = and(
        eq(cardPriceChanges.orgId, orgId),
        source ? eq(cardPriceChanges.source, source) : undefined,
      );
      const [count] = await tx
        .select({ total: sql<number>`count(*)::int` })
        .from(cardPriceChanges)
        .where(where);
      const rows = await tx
        .select({
          change: cardPriceChanges,
          currentScanGuid: collectionCards.guid,
          collectionGuid: collections.guid,
        })
        .from(cardPriceChanges)
        .leftJoin(
          collectionCards,
          and(
            eq(collectionCards.id, cardPriceChanges.collectionCardId),
            eq(collectionCards.orgId, orgId),
          ),
        )
        .leftJoin(
          collections,
          and(eq(collections.id, collectionCards.collectionId), eq(collections.isDeleted, false)),
        )
        .where(where)
        .orderBy(desc(cardPriceChanges.createdAt), desc(cardPriceChanges.id))
        .limit(CARD_PRICE_CHANGES_PAGE_SIZE)
        .offset((page - 1) * CARD_PRICE_CHANGES_PAGE_SIZE);
      const entries = await Promise.all(
        rows.map(async ({ change, currentScanGuid, collectionGuid }) => ({
          id: change.id,
          changedAt: change.createdAt.toISOString(),
          scanId: collectionGuid ? currentScanGuid : null,
          collectionGuid,
          cardName: change.cardName,
          setCode: change.setCode,
          collectorNumber: change.collectorNumber,
          isFoil: change.isFoil,
          condition: change.condition,
          previousPrice: change.previousPrice,
          nextPrice: change.nextPrice,
          currency: change.currency,
          source: change.source as CardPriceChangeSource,
          ruleId: change.ruleId,
          ruleName: change.ruleName,
          userName: change.userId ? await getUserDisplayName(change.userId) : null,
        })),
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
