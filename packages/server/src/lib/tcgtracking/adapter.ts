import { sql } from "drizzle-orm";
import type { CardSearchAdapter } from "../interfaces/card-search";
import type { TcgtrackingLinkData } from "../interfaces/tcgtracking";
import { tcgtrackingCardImage } from "./catalog";
import {
  TCGTRACKING_FALLBACK_SOURCE,
  TCGTRACKING_NO_CARDMARKET_PRODUCT_ID,
  TCGTRACKING_LINKED_CARDMARKET_ID_SQL,
  TCGTRACKING_PRODUCT_CARDMARKET_ID_SQL,
  TCGTRACKING_PRODUCT_ID_SQL,
  TCGTRACKING_PRODUCT_PRINTED_SET_TOTAL_SQL,
} from "../constants/tcgtracking";
import {
  isTcgtrackingFallbackData,
  normalizeTcgtrackingFallback,
  withFallbackIdentity,
} from "./fallback";
import { TCGTRACKING_GAMES } from "./games";
import { isRefusedProductId, unrefusedProductIdSql } from "./refused-products";

export function withTcgtracking(
  gameKey: string,
  adapter: CardSearchAdapter,
): CardSearchAdapter {
  const config = TCGTRACKING_GAMES[gameKey];
  const categoryId = adapter.tcgplayer?.categoryId;
  if (!config || !categoryId) return adapter;
  const superseded = sql`(data->>'supersededByCardId') IS NOT NULL`;
  const linkedProductId = sql`data->>'tcgtrackingProductId'`;
  const primaryProductId = unrefusedProductIdSql(adapter.tcgplayer?.productIdSql ?? sql`NULL`);
  const productId = config.prefersPrimaryProductId
    ? sql`coalesce(${primaryProductId}, ${linkedProductId})`
    : sql`coalesce(${linkedProductId}, ${primaryProductId})`;
  const isFallback = sql`(data->>'source') = ${TCGTRACKING_FALLBACK_SOURCE}`;

  return {
    ...adapter,
    normalizeStored(raw, id, lang) {
      if (isTcgtrackingFallbackData(raw)) {
        const fallbackCard = normalizeTcgtrackingFallback(raw, id, config);
        if (!config.normalizesFallbackThroughPrimaryAdapter || !raw.tcgtrackingSet) {
          return fallbackCard;
        }
        const primaryCard = adapter.normalizeStored(raw, id, lang);
        return primaryCard
          ? withFallbackIdentity(primaryCard, fallbackCard)
          : fallbackCard;
      }
      const card = adapter.normalizeStored(raw, id, lang);
      const productId = (raw as { tcgtrackingProductId?: unknown } | null)
        ?.tcgtrackingProductId;
      if (card && typeof productId === "number") {
        return {
          ...card,
          image: card.image?.normal ? card.image : tcgtrackingCardImage(productId),
          tcgplayerId:
            (config.prefersPrimaryProductId && card.tcgplayerId) || String(productId),
        };
      }
      return card && isRefusedProductId(raw, card.tcgplayerId)
        ? { ...card, tcgplayerId: undefined }
        : card;
    },
    tcgplayer: adapter.tcgplayer && {
      ...adapter.tcgplayer,
      productIdFromRaw: (card) => {
        const sourceProductId = adapter.tcgplayer?.productIdFromRaw?.(card);
        return isRefusedProductId(card.raw, sourceProductId) ? null : sourceProductId;
      },
      finishProducts: adapter.tcgplayer.finishProducts
        ? (card) =>
            (adapter.tcgplayer?.finishProducts?.(card) ?? []).filter(
              (finish) => !isRefusedProductId(card.raw, finish.productId),
            )
        : undefined,
      stampProducts: adapter.tcgplayer.stampProducts
        ? (card) =>
            (adapter.tcgplayer?.stampProducts?.(card) ?? []).filter(
              (stamp) => !isRefusedProductId(card.raw, stamp.productId),
            )
        : undefined,
      productIdSql: sql`CASE WHEN ${isFallback} THEN ${TCGTRACKING_PRODUCT_ID_SQL} ELSE ${productId} END`,
    },
    cardmarket: adapter.cardmarket && {
      ...adapter.cardmarket,
      productIdSql: sql`CASE WHEN ${isFallback} THEN ${TCGTRACKING_PRODUCT_CARDMARKET_ID_SQL} WHEN ${TCGTRACKING_LINKED_CARDMARKET_ID_SQL} IS NOT NULL THEN nullif(${TCGTRACKING_LINKED_CARDMARKET_ID_SQL}, ${String(TCGTRACKING_NO_CARDMARKET_PRODUCT_ID)}) ELSE ${adapter.cardmarket.productIdSql ?? sql`NULL`} END`,
      productIdFromRaw(card) {
        if (isTcgtrackingFallbackData(card.raw)) {
          return card.raw.product.cardmarket_id;
        }
        const linkedId = (card.raw as TcgtrackingLinkData | null)?.tcgtrackingCardmarketId;
        if (linkedId === TCGTRACKING_NO_CARDMARKET_PRODUCT_ID) return null;
        return linkedId ?? adapter.cardmarket?.productIdFromRaw?.(card);
      },
      productNames: adapter.cardmarket.productNames
        ? (card) =>
            isTcgtrackingFallbackData(card.raw)
              ? []
              : (adapter.cardmarket?.productNames?.(card) ?? [])
        : undefined,
    },
    printedSetTotalSql: adapter.printedSetTotalSql
      ? sql`CASE WHEN ${isFallback} THEN ${TCGTRACKING_PRODUCT_PRINTED_SET_TOTAL_SQL} ELSE (${adapter.printedSetTotalSql}) END`
      : undefined,
    releasedAtSql: adapter.releasedAtSql
      ? sql`CASE WHEN ${isFallback} THEN data->'set'->>'published_on' ELSE (${adapter.releasedAtSql}) END`
      : undefined,
    releaseSequenceSql: sql`CASE
      WHEN jsonb_typeof(data->'tcgtrackingProductId') = 'number' THEN (data->>'tcgtrackingProductId')::bigint
      WHEN ${isFallback} AND jsonb_typeof(data->'product'->'id') = 'number' THEN (data->'product'->>'id')::bigint
    END`,
    excludedFromMatchingSql: adapter.excludedFromMatchingSql
      ? sql`((${adapter.excludedFromMatchingSql}) OR ${superseded})`
      : superseded,
  };
}
