import {
  COLLECTION_CSV_IMPORT_MAX_COPIES,
  COLLECTION_CSV_IMPORT_UNMATCHED_ROWS_MAX,
  collectionCsvImportRequestSchema,
  DEFAULT_CARD_CONDITION,
  newCopyConditionFields,
  pickedCardLanguage,
  type CollectionCsvImportResult,
  type PlayingCard,
} from "@magic-vault/shared";
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { Hono, type Context } from "hono";
import { authQuery, db } from "../../db";
import { collections, games } from "../../db/schema";
import { auditedQuery } from "../../lib/audit/audited-query";
import { BulkJobStarter, isLargeBulkAction, runsQueuedOperations } from "../../lib/bulk-jobs/queue";
import { findCatalogCardKeys } from "../../lib/card-catalog";
import {
  findLanguagePrintings,
  languagePrintingKey,
} from "../../lib/card-search/language-printing";
import { resolveCardSearchForGame } from "../../lib/card-search/resolve";
import { searchCardsByIds } from "../../lib/card-search/stored-cards";
import { resolveCollectionCsvRows } from "../../lib/collection-csv-import";
import {
  csvImportJobItems,
  insertImportedCopies,
  markCollectionImportedInto,
} from "../../lib/collection-csv-import-job";
import { pricingCurrency } from "../../lib/card-pricing";
import type { CsvImportJobItem } from "../../lib/interfaces/bulk-jobs";
import { loadOrgPricing } from "../../lib/price-source";
import { requestAcceptsCardmarketConditions } from "../../lib/condition-scale";
import type { ResolvedCollectionCsvImport } from "../../lib/interfaces/collection-csv-import";
import { savedCardCatalogKeys, slimSavedCardSnapshots } from "../../lib/saved-cards";
import { emitCollectionCardsChanged } from "../../lib/session-stream";
import {
  markRequestAsReadOnly,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";

async function resolveImport(
  c: Context<AppEnv>,
): Promise<ResolvedCollectionCsvImport | Response> {
  const parsed = collectionCsvImportRequestSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) {
    return c.json({ success: false, message: "Invalid import rows." }, 400);
  }
  const { rows, includeMatchedRows, canRunInBackground } = parsed.data;
  const [collection] = await authQuery(c.get("jwtClaims"), (tx) =>
    tx
      .select({ id: collections.id, name: collections.name, lang: collections.lang, gameKey: games.key })
      .from(collections)
      .innerJoin(games, eq(games.id, collections.gameId))
      .where(
        and(
          eq(collections.guid, c.req.param("guid") ?? ""),
          eq(collections.orgId, c.get("orgId")),
          eq(collections.isDeleted, false),
        ),
      )
      .limit(1),
  );
  if (!collection) {
    return c.json({ success: false, message: "Collection not found." }, 404);
  }
  const resolved = resolveCardSearchForGame(collection.gameKey, collection.lang);
  if (!resolved) {
    return c.json({ success: false, message: "This game has no card catalog." }, 400);
  }

  const cardIdByLine = await resolveCollectionCsvRows(resolved, rows);
  const cards = await searchCardsByIds(resolved, [...new Set(cardIdByLine.values())]);
  const languagePrintings = await findLanguagePrintings(
    db,
    collection.gameKey,
    collection.lang,
    rows.flatMap((row) => {
      const cardId = cardIdByLine.get(row.lineNumber);
      return cardId && row.language ? [{ cardId, language: row.language }] : [];
    }),
  );
  const matched: ResolvedCollectionCsvImport["matched"] = [];
  const unmatchedRows: CollectionCsvImportResult["unmatchedRows"] = [];
  let unmatchedRowCount = 0;
  for (const row of rows) {
    const cardId = cardIdByLine.get(row.lineNumber);
    const card = cardId ? cards.get(cardId) : undefined;
    if (cardId && card) {
      const languagePrinting = row.language
        ? languagePrintings.get(languagePrintingKey({ cardId, language: row.language }))
        : undefined;
      matched.push({ row, card: languagePrinting ?? card });
      continue;
    }
    unmatchedRowCount++;
    if (unmatchedRows.length < COLLECTION_CSV_IMPORT_UNMATCHED_ROWS_MAX) {
      unmatchedRows.push({
        lineNumber: row.lineNumber,
        name: row.name,
        setCode: row.setCode,
        collectorNumber: row.collectorNumber,
        quantity: row.quantity,
      });
    }
  }
  const matchedCopies = matched.reduce((sum, { row }) => sum + row.quantity, 0);
  if (matchedCopies > COLLECTION_CSV_IMPORT_MAX_COPIES) {
    return c.json(
      {
        success: false,
        message: `An import can add at most ${COLLECTION_CSV_IMPORT_MAX_COPIES} cards.`,
      },
      400,
    );
  }
  return {
    collectionId: collection.id,
    collectionName: collection.name,
    canRunInBackground,
    scope: { gameKey: collection.gameKey, lang: collection.lang },
    matched,
    result: {
      matchedCopies,
      importedCopies: 0,
      unmatchedRowCount,
      unmatchedRows,
      ...(includeMatchedRows && {
        matchedRows: matched.map(({ row, card }) => ({
          lineNumber: row.lineNumber,
          quantity: row.quantity,
          name: card.name,
          setCode: card.set,
          setName: card.setName,
          collectorNumber: card.collectorNumber,
        })),
      }),
    },
  };
}

export const collectionCsvImportRoute = new Hono<AppEnv>()
  .post(
    "/:guid/cards/csv-import/preview",
    requireAuth,
    requireOrg,
    markRequestAsReadOnly,
    async (c) => {
      const resolved = await resolveImport(c);
      if (resolved instanceof Response) return resolved;
      return c.json({ success: true, data: resolved.result });
    },
  )
  .post("/:guid/cards/csv-import", requireAuth, requireOrg, async (c) => {
    const resolved = await resolveImport(c);
    if (resolved instanceof Response) return resolved;
    const { collectionId, collectionName, canRunInBackground, scope, matched, result } = resolved;
    if (matched.length === 0) return c.json({ success: true, data: result });

    const orgId = c.get("orgId");
    const userId = c.get("userId");
    const printingKey = (card: PlayingCard) => `${card.lang ?? scope.lang}|${card.id}`;
    const distinctCards = [
      ...new Map(matched.map(({ card }) => [printingKey(card), card])).values(),
    ];
    const inCatalog = await findCatalogCardKeys(
      distinctCards.flatMap((card) => savedCardCatalogKeys(scope, card, null)),
    );
    const snapshotByPrinting = new Map(
      distinctCards.map((card) => [
        printingKey(card),
        slimSavedCardSnapshots(scope, card, null, inCatalog).card,
      ]),
    );

    const acceptsCardmarketConditions = await requestAcceptsCardmarketConditions(c);
    const items: CsvImportJobItem[] = matched.map(({ row, card }) => {
      const isFoil = row.isFoil ?? !!card.foilOnlyFoilType;
      return {
        quantity: row.quantity,
        card: snapshotByPrinting.get(printingKey(card)) ?? card,
        isFoil,
        foilType: isFoil ? (card.foilOnlyFoilType ?? null) : null,
        ...newCopyConditionFields(
          { condition: row.condition ?? DEFAULT_CARD_CONDITION, cardmarketCondition: row.cardmarketCondition },
          acceptsCardmarketConditions,
        ),
        language: row.language ?? pickedCardLanguage(card),
        cost: row.cost ?? null,
      };
    });
    const collectionGuid = c.req.param("guid");
    const importedAt = new Date();
    const inBackground =
      isLargeBulkAction(result.matchedCopies) && (await runsQueuedOperations(c, canRunInBackground));
    const jobs = new BulkJobStarter();

    const queuedJob = await auditedQuery(c, async (tx) => {
      const currency = pricingCurrency(await loadOrgPricing(tx, orgId));
      if (inBackground) {
        return jobs.queue(tx, c, {
          subjectGuid: randomUUID(),
          subjectName: collectionName,
          plan: {
            kind: "csvImport",
            collectionId,
            collectionGuid,
            copyCount: result.matchedCopies,
            currency,
            importedAt: importedAt.toISOString(),
            items: csvImportJobItems(items),
          },
        });
      }
      await insertImportedCopies(tx, { orgId, userId, collectionId, currency, importedAt }, items);
      await markCollectionImportedInto(tx, collectionId);
      return null;
    });
    if (queuedJob) {
      jobs.startAfterCommit();
      const data: CollectionCsvImportResult = { ...result, queuedJob };
      return c.json({ success: true, data });
    }

    emitCollectionCardsChanged(orgId, collectionGuid);
    return c.json({
      success: true,
      data: { ...result, importedCopies: result.matchedCopies },
    });
  });
