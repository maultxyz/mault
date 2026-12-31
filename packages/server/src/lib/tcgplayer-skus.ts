import {
  DEFAULT_CARD_CONDITION,
  FIRST_EDITION_STAMP,
  FOIL_FINISH_LABEL,
  UNLIMITED_EDITION_STAMP,
  type GroupedEntry,
  type PlayingCard,
  type TcgplayerSkuMatch,
} from "@magic-vault/shared";
import { and, eq, inArray } from "drizzle-orm";
import { singleStatementDb } from "../db";
import { tcgplayerPrices, tcgplayerProducts, tcgplayerSkus } from "../db/schema";
import { ADAPTERS_BY_GAME_KEY } from "./card-search/resolve";
import {
  hasSeveralEditions,
  skuLanguageCode,
  tcgplayerProductIdOf,
  withoutUnlimited,
} from "./card-search/tcgplayer-prices";
import {
  TCGPLAYER_EDITION_WORDS_PATTERN,
  TCGPLAYER_SKU_CONDITION_COLUMNS,
  TCGPLAYER_SKU_CONDITION_PRICE_COLUMNS,
} from "./constants/tcgtracking";
import { onlyPriceRecord } from "./card-search/only-price-record";
import { tcgplayerStampProductsOf } from "./card-search/token-back-prices";
import type { TcgplayerPricing } from "./interfaces/card-search";
import type { TcgplayerSkuRow, TcgplayerSkuTarget } from "./interfaces/tcgplayer-skus";

function variantFoilType(pricing: TcgplayerPricing, variant: string): string {
  const name = variant.trim().replace(TCGPLAYER_EDITION_WORDS_PATTERN, "");
  return (pricing.foilTypeOfVariant?.(name) ?? name).toLowerCase();
}

function specifiedFoilType(entry: GroupedEntry): string | null {
  const foilType = entry.foilType?.trim();
  return !foilType || foilType.toLowerCase() === FOIL_FINISH_LABEL.toLowerCase() ? null : foilType;
}

function mainProductFoilVariants(
  pricing: TcgplayerPricing,
  card: PlayingCard,
  foilType: string | null,
): string[] {
  const { price, priceFoil } = pricing.subTypes(card);
  if (pricing.hasNoFoilVariants) return price;
  if (!foilType) return priceFoil;
  if (pricing.mainProductHasFoilType) {
    return pricing.mainProductHasFoilType(card, foilType) ? priceFoil : [];
  }
  const wantedFoilType = variantFoilType(pricing, foilType);
  return priceFoil.filter((variant) => variantFoilType(pricing, variant) === wantedFoilType);
}

function editionVariants(pricing: TcgplayerPricing, stamp: string, isFoil: boolean): string[] {
  const editions = pricing.editionSubTypes;
  const subTypes =
    stamp === FIRST_EDITION_STAMP
      ? editions?.firstEdition
      : stamp === UNLIMITED_EDITION_STAMP
        ? editions?.unlimited
        : undefined;
  return (isFoil ? subTypes?.priceFoil : subTypes?.price) ?? [];
}

export function skuTargetsFor(
  pricing: TcgplayerPricing,
  entry: GroupedEntry,
): TcgplayerSkuTarget[] {
  const { card, condition, isFoil, stamp } = entry;
  const languageCode = skuLanguageCode(entry.language);
  const targetOf = (productId: number, variants: string[]): TcgplayerSkuTarget => ({
    productId,
    variants,
    condition,
    languageCode,
    ...(!stamp && pricing.editionSubTypes ? { editions: pricing.editionSubTypes } : {}),
  });
  const mainProductId = tcgplayerProductIdOf(pricing, card);
  const mainTargets = (variants: string[]) =>
    mainProductId === null ? [] : [targetOf(mainProductId, variants)];

  if (stamp) {
    const stamped = tcgplayerStampProductsOf(pricing, card).find(
      (product) => product.stamp === stamp && product.isFoil === isFoil,
    );
    return stamped
      ? [targetOf(stamped.productId, stamped.subTypes)]
      : mainTargets(pricing.stampSubTypes?.[stamp] ?? editionVariants(pricing, stamp, isFoil));
  }
  if (!isFoil) {
    const { price, priceFoil } = pricing.subTypes(card);
    return mainTargets(price.filter((variant) => !priceFoil.includes(variant)));
  }

  const foilType = specifiedFoilType(entry);
  const separateProducts = (pricing.finishProducts?.(card) ?? []).filter(
    (product) => product.productId !== mainProductId,
  );
  const mainFoilTargets = mainTargets(mainProductFoilVariants(pricing, card, foilType));
  if (!foilType) {
    return [
      ...mainFoilTargets,
      ...separateProducts.map((product) => targetOf(product.productId, product.subTypes)),
    ];
  }
  const separateProduct = separateProducts.find(
    (product) => product.foilType.toLowerCase() === foilType.toLowerCase(),
  );
  return separateProduct
    ? [targetOf(separateProduct.productId, separateProduct.subTypes)]
    : mainFoilTargets;
}

export function exactSkuRow(
  target: TcgplayerSkuTarget,
  productRows: TcgplayerSkuRow[],
): TcgplayerSkuRow | null {
  const isEditionUnknown = hasSeveralEditions(
    target.editions,
    new Set(productRows.map((row) => row.variant)),
  );
  const variants =
    isEditionUnknown && target.editions
      ? withoutUnlimited(target.variants, target.editions)
      : target.variants;
  const row = onlyPriceRecord(productRows.filter((row) => variants.includes(row.variant)));
  return row && row[TCGPLAYER_SKU_CONDITION_COLUMNS[target.condition]] != null ? row : null;
}

export function entrySkuId(
  pricing: TcgplayerPricing,
  entry: GroupedEntry,
  skuRows: TcgplayerSkuRow[],
): number | null {
  const skuIds = skuTargetsFor(pricing, entry).flatMap((target) => {
    const row = exactSkuRow(
      target,
      skuRows.filter(
        ({ productId, language }) =>
          productId === target.productId && language === target.languageCode,
      ),
    );
    return row ? [row[TCGPLAYER_SKU_CONDITION_COLUMNS[target.condition]]] : [];
  });
  return skuIds.length === 1 ? skuIds[0] : null;
}

export async function resolveTcgplayerSkus(
  gameKey: string | undefined,
  entries: GroupedEntry[],
): Promise<(TcgplayerSkuMatch | null)[]> {
  const pricing = gameKey ? ADAPTERS_BY_GAME_KEY[gameKey]?.tcgplayer : undefined;
  if (!pricing) return entries.map(() => null);

  const targetsByEntry = entries.map((entry) => skuTargetsFor(pricing, entry));
  const productIds = [
    ...new Set(targetsByEntry.flat().map((target) => target.productId)),
  ];
  if (productIds.length === 0) return entries.map(() => null);

  const rows = await singleStatementDb
    .select()
    .from(tcgplayerSkus)
    .where(
      and(
        eq(tcgplayerSkus.categoryId, pricing.categoryId),
        inArray(tcgplayerSkus.productId, productIds),
      ),
    );
  const rowsByProductLanguage = new Map<string, (typeof rows)[number][]>();
  for (const row of rows) {
    const key = `${row.productId}:${row.language}`;
    const existingEntries = rowsByProductLanguage.get(key);
    if (existingEntries) existingEntries.push(row);
    else rowsByProductLanguage.set(key, [row]);
  }

  const products = await singleStatementDb
    .select({
      productId: tcgplayerProducts.productId,
      name: tcgplayerProducts.name,
      setName: tcgplayerProducts.groupName,
      number: tcgplayerProducts.number,
      rarity: tcgplayerProducts.rarity,
    })
    .from(tcgplayerProducts)
    .where(inArray(tcgplayerProducts.productId, productIds));
  const productsById = new Map(
    products.map(({ productId, ...product }) => [productId, product]),
  );

  const prices = await singleStatementDb
    .select({
      productId: tcgplayerPrices.productId,
      subType: tcgplayerPrices.subType,
      marketPrice: tcgplayerPrices.marketPrice,
      lowPrice: tcgplayerPrices.lowPrice,
    })
    .from(tcgplayerPrices)
    .where(
      and(
        eq(tcgplayerPrices.categoryId, pricing.categoryId),
        inArray(tcgplayerPrices.productId, productIds),
      ),
    );
  const marketPricesByVariant = new Map(
    prices.map((price) => [
      `${price.productId}:${price.subType}`,
      price.marketPrice ?? price.lowPrice,
    ]),
  );

  return targetsByEntry.map((targets) => {
    if (targets.length === 0) return null;
    const rowOf = (target: TcgplayerSkuTarget) =>
      exactSkuRow(
        target,
        rowsByProductLanguage.get(`${target.productId}:${target.languageCode}`) ?? [],
      );
    const matchingTargets = targets.filter(rowOf);
    if (matchingTargets.length > 1) return null;
    const target = matchingTargets[0] ?? targets[0];
    const matchedRow = rowOf(target);
    const productId = String(target.productId);
    const product = productsById.get(target.productId) ?? null;
    if (!matchedRow) {
      return {
        productId,
        variant: target.variants[0] ?? null,
        skuId: null,
        marketPrice: null,
        product,
      };
    }
    return {
      productId,
      variant: matchedRow.variant,
      skuId: String(matchedRow[TCGPLAYER_SKU_CONDITION_COLUMNS[target.condition]]),
      marketPrice:
        matchedRow[TCGPLAYER_SKU_CONDITION_PRICE_COLUMNS[target.condition]] ??
        (target.condition === DEFAULT_CARD_CONDITION
          ? marketPricesByVariant.get(`${target.productId}:${matchedRow.variant}`)
          : null) ??
        null,
      product,
    };
  });
}
