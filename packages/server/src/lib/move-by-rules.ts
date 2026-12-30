import {
  collectionGuidFromMoveTarget,
  moveRuleCard,
  moveTargetForCard,
  moveTargetsOfRules,
  withCardLanguageRuleField,
  withScanRuleFields,
  type BulkMoveRules,
  type FieldMeta,
  type PlayingCardWithDistance,
} from "@magic-vault/shared";
import { and, eq, sql } from "drizzle-orm";
import type { Transaction } from "../db";
import { collectionCards, collections, games, storageLocations } from "../db/schema";
import { logActivity } from "./activity-log";
import { cardWithStoredPricesSql } from "./card-price-sql";
import { moveCardsToCollection } from "./collection-card-bulk-actions";
import { BULK_JOB_MOVE_BY_RULES_CHUNK_SIZE, NO_BULK_JOB_TOTALS } from "./constants/bulk-jobs";
import type { AuditRecorder } from "./interfaces/audit";
import type {
  AfterBulkJobCommit,
  BulkJobHandler,
  BulkJobPlanSettings,
  MoveByRulesJobPlan,
} from "./interfaces/bulk-jobs";
import type { CardForRules, CardToMoveByRules, MoveByRulesTargets } from "./interfaces/move-by-rules";
import { hydrateSavedCards, withCollectionLanguage } from "./saved-cards";
import { emitCollectionCardsChanged, emitToOrg } from "./session-stream";
import { integerArraySql, uuidArraySql } from "./sql-arrays";
import { moveCardsToLocation } from "./storage-locations";
import { recordCardsStoredWebhookEvents } from "./webhooks/event-outbox";

export async function findMoveByRulesTargets(
  tx: Transaction,
  orgId: string,
  gameId: number,
  rules: BulkMoveRules,
): Promise<MoveByRulesTargets> {
  const targets = moveTargetsOfRules(rules);
  const collectionGuids = targets.flatMap((target) => collectionGuidFromMoveTarget(target) ?? []);
  const locationGuids = targets.filter((target) => !collectionGuidFromMoveTarget(target));
  const collectionRows =
    collectionGuids.length === 0
      ? []
      : await tx
          .select({ id: collections.id, guid: collections.guid })
          .from(collections)
          .where(
            and(
              sql`${collections.guid} = ANY(${uuidArraySql(collectionGuids)})`,
              eq(collections.orgId, orgId),
              eq(collections.gameId, gameId),
              eq(collections.isDeleted, false),
            ),
          );
  const locationRows =
    locationGuids.length === 0
      ? []
      : await tx
          .select({ id: storageLocations.id, guid: storageLocations.guid })
          .from(storageLocations)
          .where(
            and(
              sql`${storageLocations.guid} = ANY(${uuidArraySql(locationGuids)})`,
              eq(storageLocations.orgId, orgId),
              eq(storageLocations.isDeleted, false),
            ),
          );
  return {
    collectionIdByGuid: new Map(collectionRows.map((row) => [row.guid!, row.id])),
    locationIdByGuid: new Map(locationRows.map((row) => [row.guid!, row.id])),
  };
}

export async function loadRuleFields(tx: Transaction, gameId: number): Promise<FieldMeta[]> {
  const [game] = await tx
    .select({ key: games.key, fieldDefinitions: games.fieldDefinitions, foilTypes: games.foilTypes })
    .from(games)
    .where(eq(games.id, gameId));
  if (!game) return [];
  return withCardLanguageRuleField(
    withScanRuleFields(
      (game.fieldDefinitions as FieldMeta[] | null) ?? [],
      (game.foilTypes as string[] | null) ?? [],
      game.key,
    ),
  );
}

export async function loadCardsForRules(
  tx: Transaction,
  orgId: string,
  gameId: number,
  collectionCardIds: number[],
): Promise<CardForRules[]> {
  const rows = await tx
    .select({
      id: collectionCards.id,
      scanId: sql<string>`${collectionCards.guid}::text`,
      card: sql<PlayingCardWithDistance>`${cardWithStoredPricesSql(sql`${collectionCards.card}`)}`,
      isFoil: collectionCards.isFoil,
      foilType: collectionCards.foilType,
      stamp: collectionCards.stamp,
      language: collectionCards.language,
      locationId: collectionCards.locationId,
      collectionId: collections.id,
      collectionGuid: sql<string>`${collections.guid}::text`,
      lang: collections.lang,
      gameKey: games.key,
    })
    .from(collectionCards)
    .innerJoin(collections, eq(collections.id, collectionCards.collectionId))
    .innerJoin(games, eq(games.id, collections.gameId))
    .where(
      and(
        sql`${collectionCards.id} = ANY(${integerArraySql(collectionCardIds)})`,
        eq(collectionCards.orgId, orgId),
        eq(collections.gameId, gameId),
        eq(collections.isDeleted, false),
      ),
    );
  const cards = await hydrateSavedCards(rows, { includeRaw: true });
  return rows.map((row, index) => ({
    row,
    ruleCard: moveRuleCard(withCollectionLanguage(cards[index], row.lang), row),
  }));
}

async function loadCardsByMoveTarget(
  tx: Transaction,
  orgId: string,
  plan: BulkJobPlanSettings<MoveByRulesJobPlan>,
  collectionCardIds: number[],
): Promise<Map<string, CardToMoveByRules[]>> {
  const cardsByTarget = new Map<string, CardToMoveByRules[]>();
  const cards = await loadCardsForRules(tx, orgId, plan.gameId, collectionCardIds);
  if (cards.length === 0) return cardsByTarget;
  const fieldDefinitions = await loadRuleFields(tx, plan.gameId);
  cards.forEach(({ row, ruleCard }) => {
    const target = moveTargetForCard(ruleCard, plan, fieldDefinitions);
    const targetCards = cardsByTarget.get(target);
    if (targetCards) targetCards.push(row);
    else cardsByTarget.set(target, [row]);
  });
  return cardsByTarget;
}

export async function moveCardsByRules(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  plan: BulkJobPlanSettings<MoveByRulesJobPlan>,
  collectionCardIds: number[],
): Promise<{ movedCount: number; afterCommit: AfterBulkJobCommit }> {
  const { collectionIdByGuid, locationIdByGuid } = await findMoveByRulesTargets(tx, orgId, plan.gameId, plan);
  const cardsByTarget = await loadCardsByMoveTarget(tx, orgId, plan, collectionCardIds);
  const afterCommits: AfterBulkJobCommit[] = [];
  let movedCount = 0;

  for (const target of moveTargetsOfRules(plan)) {
    const cards = cardsByTarget.get(target) ?? [];
    const targetCollectionId = collectionIdByGuid.get(collectionGuidFromMoveTarget(target) ?? "");
    const locationId = locationIdByGuid.get(target);
    if (targetCollectionId !== undefined) {
      const sourceCollectionIds = new Set(cards.map((card) => card.collectionId));
      sourceCollectionIds.delete(targetCollectionId);
      for (const sourceCollectionId of sourceCollectionIds) {
        const sourceCards = cards.filter((card) => card.collectionId === sourceCollectionId);
        const moved = await moveCardsToCollection(tx, audit, {
          orgId,
          sourceCollectionGuid: sourceCards[0].collectionGuid,
          sourceCollectionId,
          targetCollectionId,
          scanIds: sourceCards.map((card) => card.scanId),
        });
        movedCount += moved.movedScanIds.length;
        afterCommits.push(moved.afterCommit);
      }
    } else if (locationId !== undefined) {
      const cardsToStore = cards.filter((card) => card.locationId !== locationId);
      if (cardsToStore.length === 0) continue;
      const movedScanIds = await moveCardsToLocation(tx, audit, {
        orgId,
        locationId,
        collectionCardIds: cardsToStore.map((card) => card.id),
      });
      await tx
        .update(storageLocations)
        .set({ lastUsedAt: new Date() })
        .where(eq(storageLocations.id, locationId));
      await recordCardsStoredWebhookEvents(tx, orgId, target, movedScanIds);
      movedCount += movedScanIds.length;
      afterCommits.push(() => {
        for (const collectionGuid of new Set(cardsToStore.map((card) => card.collectionGuid))) {
          emitCollectionCardsChanged(orgId, collectionGuid);
        }
      });
    }
  }
  return { movedCount, afterCommit: () => afterCommits.forEach((afterCommit) => afterCommit()) };
}

export async function finishMoveByRules(
  audit: AuditRecorder,
  orgId: string,
  movedCount: number,
): Promise<AfterBulkJobCommit> {
  if (movedCount > 0) {
    await logActivity(audit, { action: "cards.moved", summary: null, details: { count: movedCount } });
  }
  return () => emitToOrg(orgId, "collections_changed", {});
}

export async function loadCardsQueuedForMoveByRules(tx: Transaction, orgId: string, scanIds: string[]) {
  const rows = await tx
    .select({ id: collectionCards.id, gameId: collections.gameId })
    .from(collectionCards)
    .innerJoin(collections, eq(collections.id, collectionCards.collectionId))
    .where(
      and(
        eq(collectionCards.orgId, orgId),
        eq(collections.isDeleted, false),
        sql`${collectionCards.guid} = ANY(${uuidArraySql(scanIds)})`,
      ),
    )
    .orderBy(collectionCards.scannedAt, collectionCards.id);
  const gameIds = new Set(rows.map((row) => row.gameId));
  return {
    collectionCardIds: rows.map((row) => row.id),
    gameId: gameIds.size === 1 ? rows[0].gameId : null,
  };
}

export const moveByRulesJobHandler: BulkJobHandler<MoveByRulesJobPlan> = {
  chunkSize: BULK_JOB_MOVE_BY_RULES_CHUNK_SIZE,
  finishChangesNonCardData: false,
  async runChunk(tx, audit, { job, items, totals }) {
    const { movedCount, afterCommit } = await moveCardsByRules(tx, audit, job.orgId, job.plan, items);
    totals.changedCount += movedCount;
    return afterCommit;
  },
  finish: (_tx, audit, job) =>
    finishMoveByRules(audit, job.orgId, (job.totals ?? NO_BULK_JOB_TOTALS).changedCount),
};
