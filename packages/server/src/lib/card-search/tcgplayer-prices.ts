import {
  CARD_CONDITIONS,
  FIRST_EDITION_STAMP,
  UNLIMITED_EDITION_STAMP,
  DEFAULT_CARD_CONDITION,
  type CardConditionListingCounts,
  type CardConditionPrices,
  type CardFinishPrices,
  type CardStampPrices,
  type PlayingCard,
  type PlayingCardPriceRange,
} from "@magic-vault/shared";
import { and, eq, inArray } from "drizzle-orm";
import { singleStatementDb } from "../../db";
import { tcgplayerPrices, tcgplayerSkus } from "../../db/schema";
import {
  TCGPLAYER_DEFAULT_LANGUAGE_CODE,
  TCGPLAYER_EDITION_WORDS_PATTERN,
  TCGPLAYER_SKU_CONDITION_LISTING_COUNT_COLUMNS,
  TCGPLAYER_SKU_CONDITION_PRICE_COLUMNS,
  TCGTRACKING_SKU_LANGUAGE_CODES,
} from "../constants/tcgtracking";
import type {
  CardSearchAdapter,
  TcgplayerEditionSubTypes,
  TcgplayerFinishProduct,
  TcgplayerPricing,
  TcgplayerStampProduct,
  TcgplayerSubTypes,
} from "../interfaces/card-search";
import type { TokenBackPriceSource } from "../interfaces/token-back-prices";
import { onlyPriceRecord } from "./only-price-record";
import { tcgplayerTokenBackProducts, withTokenBackPrices } from "./token-back-prices";

export function tcgplayerProductIdOf(
  pricing: TcgplayerPricing,
  card: PlayingCard,
): number | null {
  const id = Number(card.tcgplayerId ?? pricing.productIdFromRaw?.(card));
  return Number.isInteger(id) && id > 0 ? id : null;
}

export function skuLanguageCode(language: string): string {
  const normalized = language.toLowerCase();
  return TCGTRACKING_SKU_LANGUAGE_CODES[normalized] ?? normalized.toUpperCase();
}

function finishPricesFor(
  finishes: TcgplayerFinishProduct[],
  rangeOf: (productId: number, subTypes: string[]) => PlayingCardPriceRange | undefined,
  conditionPricesOf: (productId: number, subTypes: string[]) => CardConditionPrices | undefined,
  listingCountsOf: (productId: number, subTypes: string[]) => CardConditionListingCounts | undefined,
): Record<string, CardFinishPrices> | undefined {
  const pricesByFoilType: Record<string, CardFinishPrices> = {};
  for (const finish of finishes) {
    if (pricesByFoilType[finish.foilType]) continue;
    const range = rangeOf(finish.productId, finish.subTypes);
    const priceFoil = range?.market ?? range?.low ?? null;
    if (priceFoil == null) continue;
    const priceFoilByCondition = conditionPricesOf(finish.productId, finish.subTypes);
    const listingCountFoilByCondition = listingCountsOf(finish.productId, finish.subTypes);
    const prices: CardFinishPrices = {
      priceFoil,
      lowPriceFoil: range?.low ?? null,
      ...(range?.market == null ? { isLowestListingFoil: true } : {}),
      ...(priceFoilByCondition ? { priceFoilByCondition } : {}),
      ...(listingCountFoilByCondition ? { listingCountFoilByCondition } : {}),
    };
    pricesByFoilType[finish.foilType] = prices;
  }
  return Object.keys(pricesByFoilType).length > 0 ? pricesByFoilType : undefined;
}

function stampPricesFor(
  stamps: TcgplayerStampProduct[],
  rangeOf: (productId: number, subTypes: string[]) => PlayingCardPriceRange | undefined,
  conditionPricesOf: (productId: number, subTypes: string[]) => CardConditionPrices | undefined,
  listingCountsOf: (productId: number, subTypes: string[]) => CardConditionListingCounts | undefined,
): Record<string, CardStampPrices> | undefined {
  const pricesByStamp: Record<string, CardStampPrices> = {};
  for (const stampProduct of stamps) {
    const range = rangeOf(stampProduct.productId, stampProduct.subTypes);
    const marketPrice = range?.market ?? range?.low ?? null;
    if (marketPrice == null) continue;
    const conditionPrices = conditionPricesOf(
      stampProduct.productId,
      stampProduct.subTypes,
    );
    const listingCounts = listingCountsOf(stampProduct.productId, stampProduct.subTypes);
    const prices = pricesByStamp[stampProduct.stamp] ?? {};
    if (stampProduct.isFoil) {
      prices.priceFoil = marketPrice;
      prices.lowPriceFoil = range?.low ?? null;
      if (range?.market == null) prices.isLowestListingFoil = true;
      if (conditionPrices) prices.priceFoilByCondition = conditionPrices;
      if (listingCounts) prices.listingCountFoilByCondition = listingCounts;
    } else {
      prices.price = marketPrice;
      prices.lowPrice = range?.low ?? null;
      if (range?.market == null) prices.isLowestListing = true;
      if (conditionPrices) prices.priceByCondition = conditionPrices;
      if (listingCounts) prices.listingCountByCondition = listingCounts;
    }
    pricesByStamp[stampProduct.stamp] = prices;
  }
  return Object.keys(pricesByStamp).length > 0 ? pricesByStamp : undefined;
}

export function foilOnlyFoilTypeOf(
  pricing: Pick<TcgplayerPricing, "foilTypeOfVariant">,
  catalogedSkuVariants: ReadonlySet<string>,
  subTypes: TcgplayerSubTypes,
): string | undefined {
  const nonFoilSubTypes = subTypes.price.filter(
    (subType) => !subTypes.priceFoil.includes(subType),
  );
  if (nonFoilSubTypes.some((subType) => catalogedSkuVariants.has(subType))) {
    return undefined;
  }
  const foilSubType = subTypes.priceFoil.find((subType) =>
    catalogedSkuVariants.has(subType),
  );
  if (!foilSubType) return undefined;
  return pricing.foilTypeOfVariant?.(foilSubType) ?? foilSubType;
}

export function soleSeparateFoilProduct(
  finishProducts: TcgplayerFinishProduct[],
  mainProductId: number,
  subTypes: TcgplayerSubTypes,
  mainSkuVariants: ReadonlySet<string> | undefined,
): TcgplayerFinishProduct | undefined {
  if (!mainSkuVariants || subTypes.priceFoil.some((subType) => mainSkuVariants.has(subType))) {
    return undefined;
  }
  const separateProducts = finishProducts.filter((finish) => finish.productId !== mainProductId);
  return separateProducts.length === 1 ? separateProducts[0] : undefined;
}

function foilTypeOfVariant(pricing: TcgplayerPricing, variant: string): string {
  const name = variant.trim().replace(TCGPLAYER_EDITION_WORDS_PATTERN, "");
  return pricing.foilTypeOfVariant?.(name) ?? name;
}

function mainFoilTypeProducts(
  pricing: TcgplayerPricing,
  productId: number,
  foilVariants: string[],
): TcgplayerFinishProduct[] {
  const variantsByFoilType = new Map<string, string[]>();
  for (const variant of foilVariants) {
    const foilType = foilTypeOfVariant(pricing, variant);
    variantsByFoilType.set(foilType, [...(variantsByFoilType.get(foilType) ?? []), variant]);
  }
  return [...variantsByFoilType].map(([foilType, subTypes]) => ({ foilType, productId, subTypes }));
}

function mainFoilTypesOf(
  pricing: TcgplayerPricing,
  card: PlayingCard,
  mainFoilVariants: string[],
  foilOnlyFoilType: string | undefined,
): string[] {
  if (pricing.mainFoilTypes) return pricing.mainFoilTypes(card);
  if (mainFoilVariants.length === 1) return [foilTypeOfVariant(pricing, mainFoilVariants[0])];
  return mainFoilVariants.length === 0 && foilOnlyFoilType ? [foilOnlyFoilType] : [];
}

export function hasSeveralEditions(
  editions: TcgplayerEditionSubTypes | undefined,
  variants: ReadonlySet<string>,
): editions is TcgplayerEditionSubTypes {
  const isListed = ({ price, priceFoil }: TcgplayerSubTypes) =>
    [...price, ...priceFoil].some((subType) => variants.has(subType));
  return !!editions && isListed(editions.firstEdition) && isListed(editions.unlimited);
}

function editionStampProducts(
  editions: TcgplayerEditionSubTypes,
  productId: number,
): TcgplayerStampProduct[] {
  return [
    { stamp: FIRST_EDITION_STAMP, subTypes: editions.firstEdition },
    { stamp: UNLIMITED_EDITION_STAMP, subTypes: editions.unlimited },
  ].flatMap(({ stamp, subTypes }) => [
    { stamp, isFoil: false, productId, subTypes: subTypes.price },
    { stamp, isFoil: true, productId, subTypes: subTypes.priceFoil },
  ]);
}

export function withoutUnlimited(
  subTypes: string[],
  { unlimited }: TcgplayerEditionSubTypes,
): string[] {
  const unlimitedSubTypes = new Set([...unlimited.price, ...unlimited.priceFoil]);
  return subTypes.filter((subType) => !unlimitedSubTypes.has(subType));
}

export async function applyTcgplayerPrices<T extends PlayingCard>(
  adapter: CardSearchAdapter,
  cards: T[],
): Promise<T[]> {
  const pricing = adapter.tcgplayer;
  if (!pricing) return cards;

  const mainProductIdByCard = cards.map((card) => tcgplayerProductIdOf(pricing, card));
  const finishProductsByCard = cards.map(
    (card) => pricing.finishProducts?.(card) ?? [],
  );
  const stampProductsByCard = cards.map(
    (card) => pricing.stampProducts?.(card) ?? [],
  );
  const tokenBackProductsByCard = cards.map((card) => tcgplayerTokenBackProducts(pricing, card));
  const productIds = [
    ...new Set([
      ...mainProductIdByCard.flatMap((productId) => productId ?? []),
      ...finishProductsByCard.flat().map((finish) => finish.productId),
      ...stampProductsByCard.flat().map((stamp) => stamp.productId),
      ...tokenBackProductsByCard.flat().map((stamp) => stamp.productId),
    ]),
  ];
  const rows = await singleStatementDb
    .select({
      productId: tcgplayerPrices.productId,
      subType: tcgplayerPrices.subType,
      low: tcgplayerPrices.lowPrice,
      market: tcgplayerPrices.marketPrice,
    })
    .from(tcgplayerPrices)
    .where(
      and(
        eq(tcgplayerPrices.categoryId, pricing.categoryId),
        inArray(tcgplayerPrices.productId, productIds),
      ),
    );
  const ranges = new Map<string, PlayingCardPriceRange>(
    rows.map(({ productId, subType, low, market }) => [
      `${productId}:${subType}`,
      { low, market },
    ]),
  );

  const pricedSubTypesByProduct = new Map<number, string[]>();
  for (const { productId, subType } of rows) {
    pricedSubTypesByProduct.set(productId, [
      ...(pricedSubTypesByProduct.get(productId) ?? []),
      subType,
    ]);
  }

  const skuRows = await singleStatementDb
    .select()
    .from(tcgplayerSkus)
    .where(
      and(
        eq(tcgplayerSkus.categoryId, pricing.categoryId),
        inArray(tcgplayerSkus.productId, productIds),
      ),
    );
  const conditionPricesByKey = new Map<string, CardConditionPrices>();
  const listingCountsByKey = new Map<string, CardConditionListingCounts>();
  const skuVariantsByProductLanguage = new Map<string, Set<string>>();
  for (const row of skuRows) {
    const productLanguageKey = `${row.productId}:${row.language}`;
    const variants = skuVariantsByProductLanguage.get(productLanguageKey) ?? new Set<string>();
    variants.add(row.variant);
    skuVariantsByProductLanguage.set(productLanguageKey, variants);
    const entries = CARD_CONDITIONS.flatMap((condition) => {
      const price = row[TCGPLAYER_SKU_CONDITION_PRICE_COLUMNS[condition]];
      return price == null ? [] : [[condition, price] as const];
    });
    if (entries.length > 0) {
      conditionPricesByKey.set(
        `${row.productId}:${row.variant}:${row.language}`,
        Object.fromEntries(entries),
      );
    }
    const listingCountEntries = CARD_CONDITIONS.flatMap((condition) => {
      const listingCount = row[TCGPLAYER_SKU_CONDITION_LISTING_COUNT_COLUMNS[condition]];
      return listingCount == null ? [] : [[condition, listingCount] as const];
    });
    if (listingCountEntries.length > 0) {
      listingCountsByKey.set(
        `${row.productId}:${row.variant}:${row.language}`,
        Object.fromEntries(listingCountEntries),
      );
    }
  }

  return cards.map((card, i) => {
    const mainProductId = mainProductIdByCard[i];
    const languageCode = skuLanguageCode(card.lang ?? "en");
    const variantsOf = (productId: number) =>
      new Set([
        ...(pricedSubTypesByProduct.get(productId) ?? []),
        ...(skuVariantsByProductLanguage.get(`${productId}:${languageCode}`) ?? []),
      ]);
    const exactSubTypeOf = (productId: number, subTypes: string[]) => {
      const variants = variantsOf(productId);
      return onlyPriceRecord([...new Set(subTypes)].filter((subType) => variants.has(subType)));
    };
    const isSoldInDefaultLanguageToo = (productId: number) =>
      languageCode !== TCGPLAYER_DEFAULT_LANGUAGE_CODE &&
      skuVariantsByProductLanguage.has(`${productId}:${TCGPLAYER_DEFAULT_LANGUAGE_CODE}`);
    const rangeOf = (productId: number, subTypes: string[]): PlayingCardPriceRange | undefined => {
      if (isSoldInDefaultLanguageToo(productId)) {
        const market = conditionPricesOf(productId, subTypes)?.[DEFAULT_CARD_CONDITION];
        return market == null ? undefined : { low: null, market };
      }
      const range = ranges.get(`${productId}:${exactSubTypeOf(productId, subTypes)}`);
      return range?.market != null || range?.low != null ? range : undefined;
    };
    const conditionPricesOf = (productId: number, subTypes: string[]) =>
      conditionPricesByKey.get(
        `${productId}:${exactSubTypeOf(productId, subTypes)}:${languageCode}`,
      );
    const listingCountsOf = (productId: number, subTypes: string[]) =>
      listingCountsByKey.get(
        `${productId}:${exactSubTypeOf(productId, subTypes)}:${languageCode}`,
      );

    const mainVariants = mainProductId === null ? new Set<string>() : variantsOf(mainProductId);
    const editions = pricing.editionSubTypes;
    const editionProducts =
      mainProductId !== null && hasSeveralEditions(editions, mainVariants)
        ? editionStampProducts(editions, mainProductId)
        : [];
    const listedSubTypes = pricing.subTypes(card);
    const subTypes: TcgplayerSubTypes =
      editions && editionProducts.length > 0
        ? {
            price: withoutUnlimited(listedSubTypes.price, editions),
            priceFoil: withoutUnlimited(listedSubTypes.priceFoil, editions),
          }
        : listedSubTypes;
    const regularSubTypes = pricing.hasNoFoilVariants
      ? subTypes.price
      : subTypes.price.filter((subType) => !subTypes.priceFoil.includes(subType));
    const foilSubTypes = pricing.hasNoFoilVariants ? subTypes.price : subTypes.priceFoil;
    const mainFoilVariants = pricing.hasNoFoilVariants
      ? []
      : [...new Set(foilSubTypes)].filter((subType) => mainVariants.has(subType));
    const finishProducts = finishProductsByCard[i].map((finish) =>
      hasSeveralEditions(editions, variantsOf(finish.productId))
        ? { ...finish, subTypes: withoutUnlimited(finish.subTypes, editions) }
        : finish,
    );
    const separateFoils = finishProducts.filter(
      (finish) => finish.productId !== mainProductId,
    );
    const soleSeparateFoil =
      mainProductId === null
        ? onlyPriceRecord(separateFoils)
        : soleSeparateFoilProduct(finishProducts, mainProductId, subTypes, mainVariants);
    const foilProduct: Pick<TcgplayerFinishProduct, "productId" | "subTypes"> | null =
      soleSeparateFoil ??
      (mainProductId === null ? null : { productId: mainProductId, subTypes: foilSubTypes });

    const finishPrices = finishPricesFor(
      [
        ...separateFoils,
        ...finishProducts.filter((finish) => finish.productId === mainProductId),
        ...(mainProductId !== null && mainFoilVariants.length > 1
          ? mainFoilTypeProducts(pricing, mainProductId, mainFoilVariants)
          : []),
      ],
      rangeOf,
      conditionPricesOf,
      listingCountsOf,
    );
    const stampPrices = stampPricesFor(
      [
        ...(mainProductId === null
          ? []
          : Object.entries(pricing.stampSubTypes ?? {}).map(([stamp, stampSubTypes]) => ({
              stamp,
              isFoil: false,
              productId: mainProductId,
              subTypes: stampSubTypes,
            }))),
        ...editionProducts,
        ...stampProductsByCard[i],
      ],
      rangeOf,
      conditionPricesOf,
      listingCountsOf,
    );
    const listsNonFoilPrinting = adapter.sourceListsNonFoilPrinting?.(card) ?? false;
    const catalogedFoilOnlyFoilType =
      card.foilOnlyFoilType ??
      foilOnlyFoilTypeOf(
        pricing,
        new Set(
          mainProductId === null
            ? []
            : skuVariantsByProductLanguage.get(`${mainProductId}:${languageCode}`),
        ),
        listedSubTypes,
      );
    const foilOnlyFoilType = listsNonFoilPrinting ? undefined : catalogedFoilOnlyFoilType;
    const range = mainProductId === null ? undefined : rangeOf(mainProductId, regularSubTypes);
    const rangeFoil = foilProduct
      ? rangeOf(foilProduct.productId, foilProduct.subTypes)
      : undefined;
    const mainFoilTypes = soleSeparateFoil
      ? [soleSeparateFoil.foilType]
      : mainFoilTypesOf(pricing, card, mainFoilVariants, foilOnlyFoilType);
    const isPricedAsFoil = !!foilOnlyFoilType && !pricing.hasNoFoilVariants;
    const tokenBackProducts = tokenBackProductsByCard[i];
    const tokenBackPrices: TokenBackPriceSource<TcgplayerStampProduct[]> = {
      productIdOf: (back) =>
        tokenBackProducts.some((product) => product.stamp === back.name) ? back.tcgplayerProductId : undefined,
      recordFor: (productId) => tokenBackProducts.filter((product) => product.productId === productId),
      stampPricesOf: (products) => {
        const pricesByStamp = stampPricesFor(products, rangeOf, conditionPricesOf, listingCountsOf);
        return pricesByStamp ? (Object.values(pricesByStamp)[0] ?? null) : null;
      },
    };
    return withTokenBackPrices({
      ...card,
      price: isPricedAsFoil ? null : (range?.market ?? range?.low ?? null),
      priceFoil: rangeFoil?.market ?? rangeFoil?.low ?? null,
      priceRange: isPricedAsFoil ? undefined : range,
      priceRangeFoil: rangeFoil,
      finishPrices,
      mainFoilTypes: mainFoilTypes.length > 0 ? mainFoilTypes : undefined,
      hasSeveralFoilTypes:
        mainFoilVariants.length + separateFoils.length > 1 ? true : undefined,
      stampPrices,
      priceByCondition:
        mainProductId === null || isPricedAsFoil
          ? undefined
          : conditionPricesOf(mainProductId, regularSubTypes),
      priceFoilByCondition:
        foilProduct ? conditionPricesOf(foilProduct.productId, foilProduct.subTypes) : undefined,
      listingCountByCondition:
        mainProductId === null || isPricedAsFoil
          ? undefined
          : listingCountsOf(mainProductId, regularSubTypes),
      listingCountFoilByCondition:
        foilProduct ? listingCountsOf(foilProduct.productId, foilProduct.subTypes) : undefined,
      foilOnlyFoilType,
    }, tokenBackPrices);
  });
}
