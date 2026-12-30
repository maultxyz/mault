import type { PlayingCard } from "@magic-vault/shared";
import { and, asc, eq, gt, isNotNull, sql } from "drizzle-orm";
import { db } from "../db";
import { cardImageVectors, cardPrices } from "../db/schema";
import {
  cardPriceHistoryChanges,
  cardPriceHistoryKey,
  recordCardPriceHistory,
} from "./card-price-history";
import { dataSectionIsOn } from "./data-sections";
import { resolveLiveCardPrices } from "./card-search/card-prices";
import { adapterEntriesForGameKeys } from "./card-search/resolve";
import {
  CARD_PRICE_DETAIL_KEYS,
  CARD_PRICE_REFRESH_BATCH_SIZE,
  CARD_PRICE_REFRESH_PROGRESS_LOG_EVERY_BATCHES,
  CARD_PRICE_RULES_VERSION,
} from "./constants/card-prices";
import type {
  CardPriceDetails,
  CardPriceRefreshOptions,
} from "./interfaces/card-prices";

function detailsOf(card: PlayingCard): CardPriceDetails | null {
  const entries = CARD_PRICE_DETAIL_KEYS.flatMap((key) =>
    card[key] == null ? [] : [[key, card[key]]],
  );
  return entries.length > 0 ? Object.fromEntries(entries) : null;
}

const MISSING_PRICE_ROW = sql`NOT EXISTS (
  SELECT 1 FROM ${cardPrices}
  WHERE ${cardPrices.gameKey} = ${cardImageVectors.gameKey}
    AND ${cardPrices.lang} = ${cardImageVectors.lang}
    AND ${cardPrices.cardId} = ${cardImageVectors.cardId}
)`;

const CARDMARKET_PRODUCT_ID = sql<number | null>`coalesce(
  ${cardPrices.details} -> 'cardmarketPrice' ->> 'productId',
  ${cardPrices.details} -> 'cardmarketPriceFoil' ->> 'productId'
)::int`;

const PRICES_CHANGED = sql`(
  ${cardPrices.price}, ${cardPrices.priceFoil}, ${cardPrices.priceEur},
  ${cardPrices.priceEurFoil}, ${cardPrices.priceCardKingdom},
  ${cardPrices.priceCardKingdomFoil}, ${cardPrices.priceManapool}, ${cardPrices.priceManapoolFoil},
  ${cardPrices.details}, ${cardPrices.rulesVersion}
) IS DISTINCT FROM (
  excluded.price, excluded.price_foil, excluded.price_eur,
  excluded.price_eur_foil, excluded.price_card_kingdom,
  excluded.price_card_kingdom_foil, excluded.price_manapool, excluded.price_manapool_foil,
  excluded.details, excluded.rules_version
)`;

export async function refreshCardPrices({
  log,
  onlyMissing,
  gameKeys,
}: CardPriceRefreshOptions): Promise<number> {
  let total = 0;
  for (const [gameKey, adapter] of adapterEntriesForGameKeys(gameKeys)) {
    if (!adapter.tcgplayer && !adapter.cardmarket && !adapter.cardkingdom && !adapter.manapool) {
      continue;
    }

    let written = 0;
    let lastId = 0;
    let batches = 0;
    log(`${gameKey}: refreshing card prices...`);
    for (;;) {
      const rows = await db
        .select({
          id: cardImageVectors.id,
          cardId: cardImageVectors.cardId,
          lang: cardImageVectors.lang,
          data: adapter.priceRefreshDataSql
            ? sql<unknown>`${adapter.priceRefreshDataSql}`
            : cardImageVectors.data,
          previousPrices: {
            price: cardPrices.price,
            priceFoil: cardPrices.priceFoil,
            priceEur: cardPrices.priceEur,
            priceEurFoil: cardPrices.priceEurFoil,
            priceCardKingdom: cardPrices.priceCardKingdom,
            priceCardKingdomFoil: cardPrices.priceCardKingdomFoil,
            priceManapool: cardPrices.priceManapool,
            priceManapoolFoil: cardPrices.priceManapoolFoil,
            rulesVersion: cardPrices.rulesVersion,
            cardmarketProductId: CARDMARKET_PRODUCT_ID,
          },
          pricedCardId: cardPrices.cardId,
        })
        .from(cardImageVectors)
        .leftJoin(
          cardPrices,
          and(
            eq(cardPrices.gameKey, cardImageVectors.gameKey),
            eq(cardPrices.lang, cardImageVectors.lang),
            eq(cardPrices.cardId, cardImageVectors.cardId),
          ),
        )
        .where(
          and(
            eq(cardImageVectors.gameKey, gameKey),
            isNotNull(cardImageVectors.data),
            gt(cardImageVectors.id, lastId),
            onlyMissing ? MISSING_PRICE_ROW : undefined,
          ),
        )
        .orderBy(asc(cardImageVectors.id))
        .limit(CARD_PRICE_REFRESH_BATCH_SIZE);
      if (rows.length === 0) break;
      lastId = rows[rows.length - 1].id;

      const normalized = rows.flatMap((row) => {
        const card = adapter.normalizeStored(row.data, row.cardId, row.lang);
        return card ? [{ row, card }] : [];
      });
      if (normalized.length === 0) continue;

      const priced = await resolveLiveCardPrices(
        adapter,
        normalized.map(({ card }) => card),
      );
      const values = normalized.map(({ row }, i) => ({
        gameKey,
        lang: row.lang,
        cardId: row.cardId,
        price: priced[i].price ?? null,
        priceFoil: priced[i].priceFoil ?? null,
        priceEur: priced[i].priceEur ?? null,
        priceEurFoil: priced[i].priceEurFoil ?? null,
        priceCardKingdom: priced[i].priceCardKingdom ?? null,
        priceCardKingdomFoil: priced[i].priceCardKingdomFoil ?? null,
        priceManapool: priced[i].priceManapool ?? null,
        priceManapoolFoil: priced[i].priceManapoolFoil ?? null,
        details: detailsOf(priced[i]),
        rulesVersion: CARD_PRICE_RULES_VERSION,
      }));
      const previousPrices = new Map(
        rows.flatMap(({ lang, cardId, pricedCardId, previousPrices: previous }) =>
          pricedCardId && previous
            ? [[cardPriceHistoryKey({ gameKey, lang, cardId }), previous] as const]
            : [],
        ),
      );

      const changed = await db.transaction(async (tx) => {
        const changedPrices = await tx
          .insert(cardPrices)
          .values(values)
          .onConflictDoUpdate({
            target: [cardPrices.gameKey, cardPrices.lang, cardPrices.cardId],
            set: {
              price: sql`excluded.price`,
              priceFoil: sql`excluded.price_foil`,
              priceEur: sql`excluded.price_eur`,
              priceEurFoil: sql`excluded.price_eur_foil`,
              priceCardKingdom: sql`excluded.price_card_kingdom`,
              priceCardKingdomFoil: sql`excluded.price_card_kingdom_foil`,
              priceManapool: sql`excluded.price_manapool`,
              priceManapoolFoil: sql`excluded.price_manapool_foil`,
              details: sql`excluded.details`,
              rulesVersion: sql`excluded.rules_version`,
              updatedAt: new Date(),
            },
            setWhere: PRICES_CHANGED,
          })
          .returning({
            gameKey: cardPrices.gameKey,
            lang: cardPrices.lang,
            cardId: cardPrices.cardId,
            price: cardPrices.price,
            priceFoil: cardPrices.priceFoil,
            priceEur: cardPrices.priceEur,
            priceEurFoil: cardPrices.priceEurFoil,
            priceCardKingdom: cardPrices.priceCardKingdom,
            priceCardKingdomFoil: cardPrices.priceCardKingdomFoil,
            priceManapool: cardPrices.priceManapool,
            priceManapoolFoil: cardPrices.priceManapoolFoil,
            cardmarketProductId: CARDMARKET_PRODUCT_ID,
          });
        if (dataSectionIsOn("priceHistory")) {
          await recordCardPriceHistory(tx, cardPriceHistoryChanges(changedPrices, previousPrices));
        }
        return changedPrices;
      });
      written += changed.length;
      batches++;
      if (batches % CARD_PRICE_REFRESH_PROGRESS_LOG_EVERY_BATCHES === 0) {
        log(
          `${gameKey}: ${batches * CARD_PRICE_REFRESH_BATCH_SIZE} cards checked, ${written} prices written so far.`,
        );
      }
    }

    total += written;
    log(
      `${gameKey}: ${written} card prices ${onlyMissing ? "added" : "added or changed"}.`,
    );
  }
  return total;
}
