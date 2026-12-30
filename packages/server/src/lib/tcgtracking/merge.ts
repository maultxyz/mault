import type { PlayingCard } from "@magic-vault/shared";
import { and, eq, like } from "drizzle-orm";
import { db } from "../../db";
import { cardImageVectors } from "../../db/schema";
import { ADAPTERS_BY_GAME_KEY } from "../card-search/resolve";
import {
  TCGTRACKING_FALLBACK_ID_PREFIX,
  TCGTRACKING_LINK_DATA_KEYS,
  TCGTRACKING_NEW_SET_WINDOW_MS,
  TCGTRACKING_NO_CARDMARKET_PRODUCT_ID,
  TCGTRACKING_SET_ALIGNMENT_MIN_FRACTION,
  TCGTRACKING_SET_ALIGNMENT_MIN_SHARED,
} from "../constants/tcgtracking";
import { TCGTRACKING_API_ROOT } from "../constants/urls";
import type {
  CardSearchAdapter,
  FetchOneResult,
  SyncSourceCard,
  SyncSourceCardDetail,
} from "../interfaces/card-search";
import type {
  TcgtrackingCatalogEntry,
  TcgtrackingFallbackData,
  TcgtrackingGameConfig,
  TcgtrackingGroupAlignment,
  TcgtrackingLinkData,
  TcgtrackingPrimaryCard,
  TcgtrackingPrimarySet,
  TcgtrackingProduct,
  TcgtrackingSameNamePrimaryCard,
  TcgtrackingSetAlignment,
  TcgtrackingStoredLink,
} from "../interfaces/tcgtracking";
import type { TcgtrackingTokenPairing } from "../interfaces/token-pairings";
import {
  loadTcgtrackingCatalog,
  tcgtrackingCardImage,
  tcgtrackingProductIdOf,
} from "./catalog";
import { downloadCardmarketProductsWithRetries } from "../cardmarket-catalog";
import { correctCardmarketProducts } from "./cardmarket-products";
import {
  isTcgtrackingFallbackData,
  toTcgtrackingFallbackSyncCard,
} from "./fallback";
import { TCGTRACKING_GAMES } from "./games";
import {
  baseCardNameKey,
  cardNameKey,
  cardNameKeysAgree,
  comparableProductName,
  collectorNumberKey,
  isMisspellingOfCardName,
  setCodeKey,
  setNameKey,
} from "./keys";
import { refusedProductIdsOf } from "./refused-products";
import { tcgplayerStampProductsOf } from "../card-search/token-back-prices";

interface MergeContext {
  config: TcgtrackingGameConfig;
  adapter: CardSearchAdapter;
  catalog: TcgtrackingCatalogEntry[];
  productsById: Map<number, TcgtrackingCatalogEntry>;
  productsByPrimaryCardId: Map<string, TcgtrackingProduct[]>;
  productsBySetId: Map<number, TcgtrackingProduct[]>;
  productNumberKeys: Map<number, string | null>;
}

function withoutLinkData(card: SyncSourceCard): SyncSourceCard {
  if (!TCGTRACKING_LINK_DATA_KEYS.some((key) => card.data.includes(`"${key}"`))) return card;
  const data = JSON.parse(card.data) as Record<string, unknown>;
  for (const key of TCGTRACKING_LINK_DATA_KEYS) delete data[key];
  return { ...card, data: JSON.stringify(data) };
}

function toPrimaryCard(
  sync: SyncSourceCard,
  context: Pick<MergeContext, "config" | "adapter">,
  lang: string,
): TcgtrackingPrimaryCard | null {
  let card;
  try {
    card = context.adapter.normalizeStored(JSON.parse(sync.data), sync.id, lang);
  } catch {
    return null;
  }
  if (!card?.name) return null;
  const number =
    context.config.numberKeyOf?.(card) ??
    (card.collectorNumber ? collectorNumberKey(card.collectorNumber) : null);
  return {
    id: sync.id,
    card: { set: card.set, setName: card.setName },
    productId:
      Number(card.tcgplayerId ?? context.adapter.tcgplayer?.productIdFromRaw?.(card)) || null,
    isBasePrinting: context.config.isBasePrinting?.(card) ?? false,
    numberKey: number,
    nameKey: cardNameKey(card.name),
    baseNameKey: baseCardNameKey(card.name),
    variantProductIds: [
      ...(context.adapter.tcgplayer?.finishProducts?.(card) ?? []),
      ...(context.adapter.tcgplayer ? tcgplayerStampProductsOf(context.adapter.tcgplayer, card) : []),
    ].map((product) => product.productId),
    sourceCardmarketProductId:
      Number(context.adapter.cardmarket?.productIdFromRaw?.(card)) || null,
    sourcePrintingId: context.config.sourcePrintingIdOf?.(card) ?? null,
  };
}

function firstPrimaryIndexByBaseName(
  primaries: (TcgtrackingPrimaryCard | null)[],
): Map<string, number> {
  const indexes = new Map<string, number>();
  primaries.forEach((primary, index) => {
    if (primary && !indexes.has(primary.baseNameKey)) {
      indexes.set(primary.baseNameKey, index);
    }
  });
  return indexes;
}

function isRecentSet(entry: TcgtrackingCatalogEntry): boolean {
  const publishedAt = Date.parse(entry.set.published_on ?? "");
  return (
    Number.isFinite(publishedAt) &&
    Date.now() - publishedAt <= TCGTRACKING_NEW_SET_WINDOW_MS
  );
}

function productsBySetIdOf(
  catalog: TcgtrackingCatalogEntry[],
): Map<number, TcgtrackingProduct[]> {
  const productsBySetId = new Map<number, TcgtrackingProduct[]>();
  for (const { product, set } of catalog) {
    const products = productsBySetId.get(set.id) ?? [];
    products.push(product);
    productsBySetId.set(set.id, products);
  }
  return productsBySetId;
}

function productNumberKeysOf(
  config: TcgtrackingGameConfig,
  catalog: TcgtrackingCatalogEntry[],
  productsBySetId: Map<number, TcgtrackingProduct[]>,
): Map<number, string | null> {
  return new Map(
    catalog.map(({ product, set }) => [
      product.id,
      config.productNumberKeyOf
        ? config.productNumberKeyOf(product, productsBySetId.get(set.id) ?? [], set)
        : product.number
          ? collectorNumberKey(product.number)
          : null,
    ]),
  );
}

function setsAlignedByName(
  catalog: TcgtrackingCatalogEntry[],
  primaries: TcgtrackingPrimaryCard[],
): Map<number, string> {
  const primarySetCodeByName = new Map(
    primaries.map((primary) => [cardNameKey(primary.card.setName), primary.card.set]),
  );
  const aligned = new Map<number, string>();
  for (const { set } of catalog) {
    const setCode = primarySetCodeByName.get(cardNameKey(set.name));
    if (setCode) aligned.set(set.id, setCode);
  }
  return aligned;
}

function linkedIndexByRepeatedPrinting(
  primaries: (TcgtrackingPrimaryCard | null)[],
  linkedProductIdByIndex: ReadonlyMap<number, number>,
): Map<number, number> {
  const linkedIndexesByPrinting = new Map<string, number[]>();
  for (const index of linkedProductIdByIndex.keys()) {
    const printingId = primaries[index]?.sourcePrintingId;
    if (!printingId) continue;
    linkedIndexesByPrinting.set(printingId, [
      ...(linkedIndexesByPrinting.get(printingId) ?? []),
      index,
    ]);
  }
  const linkedIndexByRepeat = new Map<number, number>();
  primaries.forEach((primary, index) => {
    if (!primary?.sourcePrintingId || primary.productId || linkedProductIdByIndex.has(index)) {
      return;
    }
    const linkedIndexes = linkedIndexesByPrinting.get(primary.sourcePrintingId) ?? [];
    if (linkedIndexes.length === 1) linkedIndexByRepeat.set(index, linkedIndexes[0]);
  });
  return linkedIndexByRepeat;
}

function primaryKey(
  config: TcgtrackingGameConfig,
  primary: TcgtrackingPrimaryCard,
): string | null {
  if (!primary.numberKey) return null;
  return config.numbering === "per-set"
    ? `${primary.card.set}|${primary.numberKey}`
    : primary.numberKey;
}

function alignSets(
  config: TcgtrackingGameConfig,
  catalog: TcgtrackingCatalogEntry[],
  primaries: TcgtrackingPrimaryCard[],
  productNumberKeys: Map<number, string | null>,
): Map<number, string> {
  if (config.alignsSetsByName) return setsAlignedByName(catalog, primaries);
  const aligned = new Map(
    [
      ...setsAlignedByNumberAndName(
        catalog,
        primaries,
        productNumberKeys,
        (primary) => primary.nameKey,
        (product) => cardNameKey(comparableProductName(config, product)),
      ),
    ].map(([groupId, alignment]) => [groupId, alignment.setCode]),
  );
  if (!config.fallbacksForEveryPrinting) return aligned;
  const alignedSetCodes = new Set(aligned.values());
  const bestBaseNameAlignmentBySetCode = new Map<string, TcgtrackingGroupAlignment>();
  for (const [groupId, alignment] of setsAlignedByNumberAndName(
    catalog.filter(({ set }) => !aligned.has(set.id)),
    primaries,
    productNumberKeys,
    (primary) => primary.baseNameKey,
    (product) => baseCardNameKey(comparableProductName(config, product)),
  )) {
    const best = bestBaseNameAlignmentBySetCode.get(alignment.setCode);
    if (!alignedSetCodes.has(alignment.setCode) && (!best || alignment.sharedCount > best.sharedCount)) {
      bestBaseNameAlignmentBySetCode.set(alignment.setCode, { ...alignment, groupId });
    }
  }
  for (const { groupId, setCode } of bestBaseNameAlignmentBySetCode.values()) {
    aligned.set(groupId, setCode);
  }
  return aligned;
}

function setsAlignedByNumberAndName(
  catalog: TcgtrackingCatalogEntry[],
  primaries: TcgtrackingPrimaryCard[],
  productNumberKeys: Map<number, string | null>,
  primaryNameKeyOf: (primary: TcgtrackingPrimaryCard) => string,
  productNameKeyOf: (product: TcgtrackingProduct) => string,
): Map<number, TcgtrackingSetAlignment> {
  const setsByPair = new Map<string, Set<string>>();
  for (const primary of primaries) {
    if (!primary.numberKey) continue;
    const pair = `${primary.numberKey}|${primaryNameKeyOf(primary)}`;
    setsByPair.set(
      pair,
      (setsByPair.get(pair) ?? new Set()).add(primary.card.set),
    );
  }
  const sharedByGroup = new Map<number, Map<string, number>>();
  const pairCountByGroup = new Map<number, number>();
  for (const { product, set } of catalog) {
    const number = productNumberKeys.get(product.id);
    if (!number) continue;
    pairCountByGroup.set(set.id, (pairCountByGroup.get(set.id) ?? 0) + 1);
    const primarySets = setsByPair.get(`${number}|${productNameKeyOf(product)}`);
    if (!primarySets) continue;
    const shared = sharedByGroup.get(set.id) ?? new Map<string, number>();
    for (const setCode of primarySets) {
      shared.set(setCode, (shared.get(setCode) ?? 0) + 1);
    }
    sharedByGroup.set(set.id, shared);
  }
  const groupNameKeys = new Map(catalog.map(({ set }) => [set.id, setNameKey(set.name)]));
  const primarySetNameKeys = new Map(
    primaries.map(({ card }) => [card.set, setNameKey(card.setName)]),
  );
  const aligned = new Map<number, TcgtrackingSetAlignment>();
  for (const [groupId, shared] of sharedByGroup) {
    const total = pairCountByGroup.get(groupId) ?? 0;
    const candidates = [...shared]
      .filter(
        ([, count]) =>
          count >= TCGTRACKING_SET_ALIGNMENT_MIN_SHARED &&
          count >= total * TCGTRACKING_SET_ALIGNMENT_MIN_FRACTION,
      )
      .sort((a, b) => b[1] - a[1]);
    const best =
      candidates.find(
        ([setCode]) => primarySetNameKeys.get(setCode) === groupNameKeys.get(groupId),
      ) ?? candidates[0];
    if (best) aligned.set(groupId, { setCode: best[0], sharedCount: best[1] });
  }
  return aligned;
}

function productKey(
  config: TcgtrackingGameConfig,
  entry: TcgtrackingCatalogEntry,
  alignedSets: Map<number, string>,
  productNumberKeys: Map<number, string | null>,
): string | null {
  const number = productNumberKeys.get(entry.product.id);
  if (!number) return null;
  if (config.numbering !== "per-set") return number;
  const setCode = alignedSets.get(entry.set.id);
  return setCode ? `${setCode}|${number}` : null;
}

function existingProductId(
  context: MergeContext,
  primary: TcgtrackingPrimaryCard,
): number | null {
  const id = primary.productId;
  return id !== null && Number.isInteger(id) && context.productsById.has(id)
    ? id
    : null;
}

function productOfPrimaryCardId(
  context: MergeContext,
  primaryCardId: string,
): TcgtrackingProduct | null {
  const products = context.productsByPrimaryCardId.get(primaryCardId) ?? [];
  if (products.length <= 1) return products[0] ?? null;
  return context.config.mainProductOf?.(products) ?? null;
}

function productNameAgreesWithCard(
  config: TcgtrackingGameConfig,
  primary: TcgtrackingPrimaryCard,
  product: TcgtrackingProduct,
): boolean {
  const productName = comparableProductName(config, product);
  const productBaseNameKey = baseCardNameKey(productName);
  const abbreviated = config.abbreviatedNameKeyOf;
  return (
    cardNameKeysAgree(primary.nameKey, cardNameKey(productName)) ||
    cardNameKeysAgree(primary.baseNameKey, productBaseNameKey) ||
    isMisspellingOfCardName(primary.baseNameKey, productBaseNameKey) ||
    (!!abbreviated && abbreviated(primary.baseNameKey) === abbreviated(productBaseNameKey))
  );
}

function productAgreesWithCard(
  context: MergeContext,
  alignedSets: Map<number, string>,
  primary: TcgtrackingPrimaryCard,
  entry: TcgtrackingCatalogEntry,
): boolean {
  if (productNameAgreesWithCard(context.config, primary, entry.product)) return true;
  const hasSameNumber =
    !!primary.numberKey &&
    context.productNumberKeys.get(entry.product.id) === primary.numberKey;
  return (
    hasSameNumber &&
    (context.config.numbering !== "per-set" ||
      alignedSets.get(entry.set.id) === primary.card.set)
  );
}

function soleBestFittingClaimant(
  context: MergeContext,
  alignedSets: Map<number, string>,
  entry: TcgtrackingCatalogEntry,
  claimants: TcgtrackingPrimaryCard[],
): TcgtrackingPrimaryCard | null {
  if (claimants.length <= 1) return claimants[0] ?? null;
  const productNumberKey = context.productNumberKeys.get(entry.product.id);
  const alignedSet = alignedSets.get(entry.set.id);
  const fitOf = (primary: TcgtrackingPrimaryCard) =>
    (primary.numberKey && primary.numberKey === productNumberKey ? 2 : 0) +
    (alignedSet !== undefined && alignedSet === primary.card.set ? 1 : 0);
  const bestFit = Math.max(...claimants.map(fitOf));
  const best = claimants.filter((primary) => fitOf(primary) === bestFit);
  return bestFit > 0 && best.length === 1 ? best[0] : null;
}

function isGroupOfCardSet(
  entry: TcgtrackingCatalogEntry,
  primary: TcgtrackingPrimaryCard,
): boolean {
  const cardSetNameKey = setNameKey(primary.card.setName);
  return !!cardSetNameKey && setNameKey(entry.set.name).endsWith(cardSetNameKey);
}

function productsInRequiredGroups(
  entries: TcgtrackingCatalogEntry[],
  requiredGroupNames: string[] | undefined,
): TcgtrackingCatalogEntry[] {
  if (!requiredGroupNames) return entries;
  const required = new Set(
    requiredGroupNames.map((name) => name.trim().toLowerCase()).filter(Boolean),
  );
  return entries.filter((entry) => required.has(entry.set.name.trim().toLowerCase()));
}

function pickByKey(
  primary: TcgtrackingPrimaryCard,
  candidates: TcgtrackingCatalogEntry[],
  primariesWithKey: number,
  config: TcgtrackingGameConfig,
  normalizedCard: () => PlayingCard | null,
): TcgtrackingProduct | null {
  const isBase = primary.isBasePrinting;
  if (primariesWithKey > 1 && !isBase) {
    const card = config.productMatchesParallelPrinting ? normalizedCard() : null;
    const parallels = card
      ? candidates.filter((entry) =>
          config.productMatchesParallelPrinting?.(card, entry.product),
        )
      : [];
    return parallels.length === 1 ? parallels[0].product : null;
  }
  const named = candidates.filter(
    (entry) =>
      cardNameKey(comparableProductName(config, entry.product)) ===
      primary.nameKey,
  );
  if (named.length === 1) return named[0].product;
  if (named.length > 1) {
    const setCode = setCodeKey(primary.card.set);
    const inSameSet = named.filter(
      (entry) => setCodeKey(entry.set.abbreviation ?? "") === setCode,
    );
    if (inSameSet.length === 1) return inSameSet[0].product;
    const inSameNamedSet = named.filter((entry) => isGroupOfCardSet(entry, primary));
    return inSameNamedSet.length === 1 ? inSameNamedSet[0].product : null;
  }
  return candidates.length === 1 &&
    primariesWithKey === 1 &&
    productNameAgreesWithCard(config, primary, candidates[0].product)
    ? candidates[0].product
    : null;
}

function cardmarketProductIdResolver(
  context: MergeContext,
  primaries: TcgtrackingPrimaryCard[],
): (primary: TcgtrackingPrimaryCard, linkedProductId: number | null) => number | undefined {
  if (!context.config.linksCardmarketProducts) return () => undefined;
  const productCountByCardmarketId = new Map<number, number>();
  for (const { product } of context.catalog) {
    if (!product.cardmarket_id) continue;
    productCountByCardmarketId.set(
      product.cardmarket_id,
      (productCountByCardmarketId.get(product.cardmarket_id) ?? 0) + 1,
    );
  }
  const cardCountBySourceId = new Map<number, number>();
  for (const { sourceCardmarketProductId: sourceId } of primaries) {
    if (sourceId) cardCountBySourceId.set(sourceId, (cardCountBySourceId.get(sourceId) ?? 0) + 1);
  }
  return (primary, linkedProductId) => {
    const linkedCardmarketId = context.productsById.get(linkedProductId ?? -1)?.product
      .cardmarket_id;
    if (linkedCardmarketId) {
      return productCountByCardmarketId.get(linkedCardmarketId) === 1
        ? linkedCardmarketId
        : TCGTRACKING_NO_CARDMARKET_PRODUCT_ID;
    }
    const sourceId = primary.sourceCardmarketProductId;
    if (!sourceId) return undefined;
    const belongsToAnotherCard =
      productCountByCardmarketId.has(sourceId) || (cardCountBySourceId.get(sourceId) ?? 0) > 1;
    return belongsToAnotherCard ? TCGTRACKING_NO_CARDMARKET_PRODUCT_ID : undefined;
  };
}

function stampLink<T extends SyncSourceCardDetail>(
  card: T,
  link: TcgtrackingStoredLink,
  context: MergeContext,
): T {
  const { productId, refusedProductIds, cardmarketProductId, supersededByCardId, tokenPairings } =
    link;
  const unlinkedData: TcgtrackingLinkData = {
    ...(refusedProductIds.length
      ? { tcgtrackingRefusedProductIds: [...refusedProductIds].sort((a, b) => a - b) }
      : {}),
    ...(cardmarketProductId === undefined
      ? {}
      : { tcgtrackingCardmarketId: cardmarketProductId }),
    ...(supersededByCardId ? { supersededByCardId } : {}),
    ...(tokenPairings?.length ? { tcgtrackingTokenPairings: tokenPairings } : {}),
  };
  if (productId === null) {
    return Object.keys(unlinkedData).length > 0
      ? { ...card, data: JSON.stringify({ ...JSON.parse(card.data), ...unlinkedData }) }
      : card;
  }
  const productImageUrl = tcgtrackingCardImage(productId).normal;
  const usesProductImage = card.prefersLinkedProductImage || !card.imageUrl;
  const imageUrl = usesProductImage ? productImageUrl : card.imageUrl;
  const fallbackImageUrl = usesProductImage
    ? (card.imageUrl ?? productImageUrl)
    : productImageUrl;
  const entry = context.productsById.get(productId);
  const finishProducts = entry
    ? (context.config.finishProductsOf?.(
        entry.product,
        context.productsBySetId.get(entry.set.id) ?? [],
      ) ?? [])
    : [];
  const linked: TcgtrackingLinkData = {
    tcgtrackingProductId: productId,
    ...(finishProducts.length ? { tcgtrackingFinishProducts: finishProducts } : {}),
    ...unlinkedData,
  };
  return {
    ...card,
    imageUrl,
    fallbackImageUrl,
    data: JSON.stringify({ ...JSON.parse(card.data), ...linked }),
  };
}

function storedPrimarySetOf(
  data: TcgtrackingFallbackData | undefined,
): TcgtrackingPrimarySet | undefined {
  return data?.primarySetCode
    ? { code: data.primarySetCode, name: data.primarySetName }
    : undefined;
}

async function loadStoredFallbacks(
  gameKey: string,
  lang: string,
  onlyCardId?: string,
): Promise<Map<string, TcgtrackingFallbackData>> {
  const rows = await db
    .select({ cardId: cardImageVectors.cardId, data: cardImageVectors.data })
    .from(cardImageVectors)
    .where(
      and(
        eq(cardImageVectors.gameKey, gameKey),
        eq(cardImageVectors.lang, lang),
        onlyCardId
          ? eq(cardImageVectors.cardId, onlyCardId)
          : like(cardImageVectors.cardId, `${TCGTRACKING_FALLBACK_ID_PREFIX}%`),
      ),
    );
  return new Map(
    rows.flatMap((row) =>
      isTcgtrackingFallbackData(row.data) ? [[row.cardId, row.data]] : [],
    ),
  );
}

async function loadStoredLink(
  gameKey: string,
  lang: string,
  cardId: string,
): Promise<TcgtrackingStoredLink> {
  const [row] = await db
    .select({ data: cardImageVectors.data })
    .from(cardImageVectors)
    .where(
      and(
        eq(cardImageVectors.gameKey, gameKey),
        eq(cardImageVectors.lang, lang),
        eq(cardImageVectors.cardId, cardId),
      ),
    )
    .limit(1);
  const data = row?.data as TcgtrackingLinkData | null | undefined;
  const id = Number(data?.tcgtrackingProductId);
  return {
    productId: Number.isInteger(id) && id > 0 ? id : null,
    refusedProductIds: refusedProductIdsOf(data),
    cardmarketProductId: data?.tcgtrackingCardmarketId,
    supersededByCardId: data?.supersededByCardId,
    tokenPairings: data?.tcgtrackingTokenPairings,
  };
}

async function loadContext(
  gameKey: string,
  addLog: (msg: string) => void,
  signal?: AbortSignal,
): Promise<MergeContext | null> {
  const config = TCGTRACKING_GAMES[gameKey];
  const adapter = ADAPTERS_BY_GAME_KEY[gameKey];
  const categoryId = adapter?.tcgplayer?.categoryId;
  if (!config || !adapter || !categoryId) return null;
  const catalog = await loadTcgtrackingCatalog(categoryId, addLog, signal);
  const productsByPrimaryCardId = new Map<string, TcgtrackingProduct[]>();
  for (const { product } of catalog) {
    const primaryId = config.primaryCardIdOf?.(product);
    if (!primaryId) continue;
    const products = productsByPrimaryCardId.get(primaryId);
    if (products) products.push(product);
    else productsByPrimaryCardId.set(primaryId, [product]);
  }
  const productsBySetId = productsBySetIdOf(catalog);
  return {
    config,
    adapter,
    catalog,
    productsById: new Map(catalog.map((entry) => [entry.product.id, entry])),
    productsByPrimaryCardId,
    productsBySetId,
    productNumberKeys: productNumberKeysOf(config, catalog, productsBySetId),
  };
}

async function loadTokenPairings(
  { config, adapter, catalog }: MergeContext,
  cards: SyncSourceCard[],
  signal?: AbortSignal,
): Promise<Map<string, TcgtrackingTokenPairing[]>> {
  const cardmarketGameId = adapter.cardmarket?.gameId;
  if (!config.tokenPairingsOf || cardmarketGameId === undefined) return new Map();
  return config.tokenPairingsOf(cards, catalog, () =>
    downloadCardmarketProductsWithRetries(cardmarketGameId, signal),
  );
}

export async function mergeTcgtrackingCatalog(
  gameKey: string,
  primaryCards: SyncSourceCard[],
  lang: string,
  addLog: (msg: string) => void,
  signal?: AbortSignal,
): Promise<SyncSourceCard[]> {
  if (lang !== "en") return primaryCards;
  const context = await loadContext(gameKey, addLog, signal);
  if (!context || signal?.aborted) return primaryCards;
  const { config, catalog } = context;

  for (let index = 0; index < primaryCards.length; index++) {
    primaryCards[index] = withoutLinkData(primaryCards[index]);
  }
  const primaries = primaryCards.map((card) =>
    toPrimaryCard(card, context, lang),
  );
  const knownPrimaries = primaries.filter(
    (primary): primary is TcgtrackingPrimaryCard => primary !== null,
  );
  const alignedSets =
    config.numbering === "per-set"
      ? alignSets(config, catalog, knownPrimaries, context.productNumberKeys)
      : new Map<number, string>();

  const productsByKey = new Map<string, TcgtrackingCatalogEntry[]>();
  for (const entry of catalog) {
    const key = productKey(config, entry, alignedSets, context.productNumberKeys);
    if (key) {
      const products = productsByKey.get(key) ?? [];
      products.push(entry);
      productsByKey.set(key, products);
    }
  }
  const primarySetNameByCode = new Map(
    knownPrimaries.map((primary) => [primary.card.set, primary.card.setName]),
  );
  const primarySetOf = (
    entry: TcgtrackingCatalogEntry,
  ): TcgtrackingPrimarySet | undefined => {
    const code = alignedSets.get(entry.set.id);
    if (!code) return undefined;
    const isPrintingOfPrimarySetCard =
      !config.fallbacksForEveryPrinting ||
      (groupIdsWithLinkedProducts.has(entry.set.id) &&
        !!primaryBaseNamesBySet
          .get(code)
          ?.has(baseCardNameKey(comparableProductName(config, entry.product))));
    return isPrintingOfPrimarySetCard
      ? { code, name: primarySetNameByCode.get(code) || undefined }
      : undefined;
  };
  const primaryCountByKey = new Map<string, number>();
  const primaryIdByKey = new Map<string, string>();
  const primaryBaseNames = new Set<string>();
  const primaryBaseNamesBySet = new Map<string, Set<string>>();
  const primaryHighestNumberBySet = new Map<string, number>();
  for (const primary of knownPrimaries) {
    const number = Number(primary.numberKey);
    if (primary.numberKey && Number.isInteger(number)) {
      primaryHighestNumberBySet.set(
        primary.card.set,
        Math.max(primaryHighestNumberBySet.get(primary.card.set) ?? 0, number),
      );
    }
    primaryBaseNames.add(primary.baseNameKey);
    primaryBaseNamesBySet.set(
      primary.card.set,
      (primaryBaseNamesBySet.get(primary.card.set) ?? new Set()).add(
        primary.baseNameKey,
      ),
    );
    const key = primaryKey(config, primary);
    if (!key) continue;
    primaryCountByKey.set(key, (primaryCountByKey.get(key) ?? 0) + 1);
    if (!primaryIdByKey.has(key) || primary.isBasePrinting) {
      primaryIdByKey.set(key, primary.id);
    }
  }

  const cardIdByProductId = new Map<number, string>();
  const linkedProductIdByIndex = new Map<number, number>();
  const refusedProductIdsByIndex = new Map<number, Set<number>>();
  const linkedPrimaryCountByKey = new Map<string, number>();
  const sameNumberLinkedPrimaryCountByKey = new Map<string, number>();
  const refuse = (index: number, productId: number) => {
    refusedProductIdsByIndex.set(
      index,
      (refusedProductIdsByIndex.get(index) ?? new Set()).add(productId),
    );
  };
  const link = (index: number, primary: TcgtrackingPrimaryCard, productId: number) => {
    cardIdByProductId.set(productId, primary.id);
    linkedProductIdByIndex.set(index, productId);
    const key = primaryKey(config, primary);
    if (!key) return;
    linkedPrimaryCountByKey.set(key, (linkedPrimaryCountByKey.get(key) ?? 0) + 1);
    if (context.productNumberKeys.get(productId) === primary.numberKey) {
      sameNumberLinkedPrimaryCountByKey.set(
        key,
        (sameNumberLinkedPrimaryCountByKey.get(key) ?? 0) + 1,
      );
    }
  };
  const normalizedCardAt = (index: number) =>
    context.adapter.normalizeStored(
      JSON.parse(primaryCards[index].data),
      primaryCards[index].id,
      lang,
    );

  const sharesProductsBetweenCards = !!config.severalCardsShareOneProduct;
  const sourceProductIdByIndex = new Map<number, number>();
  const sourceClaimIndexesByProductId = new Map<number, number[]>();
  primaries.forEach((primary, index) => {
    if (!primary) return;
    const productId = existingProductId(context, primary);
    if (productId === null) return;
    if (sharesProductsBetweenCards) {
      sourceProductIdByIndex.set(index, productId);
      return;
    }
    const entry = context.productsById.get(productId);
    if (!entry || !productAgreesWithCard(context, alignedSets, primary, entry)) {
      refuse(index, productId);
      return;
    }
    sourceClaimIndexesByProductId.set(productId, [
      ...(sourceClaimIndexesByProductId.get(productId) ?? []),
      index,
    ]);
  });
  for (const [productId, indexes] of sourceClaimIndexesByProductId) {
    const entry = context.productsById.get(productId);
    if (!entry) continue;
    const claimants = indexes.flatMap((index) => primaries[index] ?? []);
    const owner = soleBestFittingClaimant(context, alignedSets, entry, claimants);
    for (const index of indexes) {
      const primary = primaries[index];
      if (primary && primary === owner) {
        sourceProductIdByIndex.set(index, productId);
        link(index, primary, productId);
      } else {
        refuse(index, productId);
      }
    }
  }
  if (!sharesProductsBetweenCards) {
    primaries.forEach((primary, index) => {
      if (!primary) return;
      for (const productId of primary.variantProductIds) {
        const entry = context.productsById.get(productId);
        if (entry && !productAgreesWithCard(context, alignedSets, primary, entry)) {
          refuse(index, productId);
        }
      }
    });
  }

  for (let index = 0; index < primaryCards.length; index++) {
    const primary = primaries[index];
    if (!primary || linkedProductIdByIndex.has(index)) continue;
    const key = primaryKey(config, primary);
    const product =
      context.productsById.get(sourceProductIdByIndex.get(index) ?? -1)?.product ??
      productOfPrimaryCardId(context, primary.id) ??
      (key && !context.productsByPrimaryCardId.has(primary.id)
        ? pickByKey(
            primary,
            productsByKey.get(key) ?? [],
            primaryCountByKey.get(key) ?? 0,
            config,
            () => normalizedCardAt(index),
          )
        : null);
    if (
      !product ||
      cardIdByProductId.has(product.id) ||
      refusedProductIdsByIndex.get(index)?.has(product.id)
    ) {
      continue;
    }
    link(index, primary, product.id);
  }

  const variantProductIds = new Set(
    primaries.flatMap((primary, index) =>
      (primary?.variantProductIds ?? []).filter(
        (productId) => !refusedProductIdsByIndex.get(index)?.has(productId),
      ),
    ),
  );

  const productMatch = sharesProductsBetweenCards
    ? undefined
    : context.adapter.tcgplayer?.productMatch;
  if (productMatch) {
    const entriesByNumber = new Map<string, TcgtrackingCatalogEntry[]>();
    for (const entry of catalog) {
      const number = entry.product.number ?? "";
      entriesByNumber.set(number, [...(entriesByNumber.get(number) ?? []), entry]);
    }
    const matchIndexesByProductId = new Map<number, number[]>();
    primaries.forEach((primary, index) => {
      if (!primary || linkedProductIdByIndex.has(index)) return;
      const card = normalizedCardAt(index);
      const match = card ? productMatch(card) : null;
      if (!match) return;
      const accepted = productsInRequiredGroups(
        match.numbers
          .flatMap((number) => entriesByNumber.get(number) ?? [])
          .filter(({ product, set }) =>
            match.accepts({ name: product.name, rarity: product.rarity, groupName: set.name }),
          ),
        match.requiredGroupNames,
      );
      const productIds = [...new Set(accepted.map((entry) => entry.product.id))];
      if (productIds.length !== 1) return;
      matchIndexesByProductId.set(productIds[0], [
        ...(matchIndexesByProductId.get(productIds[0]) ?? []),
        index,
      ]);
    });
    for (const [productId, indexes] of matchIndexesByProductId) {
      const entry = context.productsById.get(productId);
      const inProductSet = indexes.filter((index) => {
        const primary = primaries[index];
        return !!primary && !!entry && isGroupOfCardSet(entry, primary);
      });
      const owners = indexes.length === 1 ? indexes : inProductSet;
      const primary = owners.length === 1 ? primaries[owners[0]] : null;
      if (
        !primary ||
        cardIdByProductId.has(productId) ||
        variantProductIds.has(productId) ||
        refusedProductIdsByIndex.get(owners[0])?.has(productId)
      ) {
        continue;
      }
      link(owners[0], primary, productId);
    }
  }

  const linkedIndexByRepeat = linkedIndexByRepeatedPrinting(primaries, linkedProductIdByIndex);
  const cardmarketProductIdOf = cardmarketProductIdResolver(context, knownPrimaries);
  const tokenPairingsByCardId = await loadTokenPairings(context, primaryCards, signal);
  for (let index = 0; index < primaryCards.length; index++) {
    const primary = primaries[index];
    const supersedingIndex = linkedIndexByRepeat.get(index);
    const linkedProductId = linkedProductIdByIndex.get(supersedingIndex ?? index) ?? null;
    primaryCards[index] = stampLink(
      primaryCards[index],
      {
        productId: linkedProductId,
        refusedProductIds: [...(refusedProductIdsByIndex.get(index) ?? [])],
        cardmarketProductId: primary ? cardmarketProductIdOf(primary, linkedProductId) : undefined,
        supersededByCardId:
          supersedingIndex === undefined ? undefined : primaries[supersedingIndex]?.id,
        tokenPairings: tokenPairingsByCardId.get(primaryCards[index].id),
      },
      context,
    );
  }

  const groupIdsWithLinkedProducts = new Set(
    [...cardIdByProductId.keys()].flatMap((productId) => {
      const entry = context.productsById.get(productId);
      return entry ? [entry.set.id] : [];
    }),
  );
  const isNumberMissingFromAlignedSet = (
    entry: TcgtrackingCatalogEntry,
    alignedSet: string,
  ): boolean => {
    const isPastPrimarySet =
      Number(context.productNumberKeys.get(entry.product.id)) >
      (primaryHighestNumberBySet.get(alignedSet) ?? Infinity);
    return (
      isPastPrimarySet ||
      !primaryBaseNamesBySet
        .get(alignedSet)
        ?.has(baseCardNameKey(comparableProductName(config, entry.product)))
    );
  };
  const isPrintingMissingFromPrimary = (
    entry: TcgtrackingCatalogEntry,
  ): boolean => {
    if (config.isNonCardProduct?.(entry.product)) return false;
    const alignedSet = alignedSets.get(entry.set.id);
    const key = productKey(config, entry, alignedSets, context.productNumberKeys);
    if (!alignedSet || !key) return true;
    const primaryCount = primaryCountByKey.get(key) ?? 0;
    return primaryCount === 0
      ? isNumberMissingFromAlignedSet(entry, alignedSet)
      : sameNumberLinkedPrimaryCountByKey.get(key) === primaryCount;
  };

  const isMissingFromPrimary = (entry: TcgtrackingCatalogEntry): boolean => {
    if (
      config.fallbacks === false ||
      cardIdByProductId.has(entry.product.id) ||
      variantProductIds.has(entry.product.id)
    ) {
      return false;
    }
    if (config.fallbacksForEveryPrinting) return isPrintingMissingFromPrimary(entry);
    if (!entry.product.number) return false;
    const baseName = baseCardNameKey(
      comparableProductName(config, entry.product),
    );
    const key = productKey(config, entry, alignedSets, context.productNumberKeys);
    if (config.numbering === "global") {
      if (!key) return false;
      const primaryCount = primaryCountByKey.get(key) ?? 0;
      return (
        primaryCount === 0 ||
        (!!config.productMatchesParallelPrinting &&
          linkedPrimaryCountByKey.get(key) === primaryCount)
      );
    }
    const alignedSet = alignedSets.get(entry.set.id);
    if (!alignedSet) {
      return isRecentSet(entry) && !primaryBaseNames.has(baseName);
    }
    return (
      !!key &&
      !primaryCountByKey.has(key) &&
      isNumberMissingFromAlignedSet(entry, alignedSet)
    );
  };

  const sameNamePrimaryIndexByBaseName = config.fallbacksBorrowSameNamePrimaryCard
    ? firstPrimaryIndexByBaseName(primaries)
    : null;
  const sameNamePrimaryCardOf = (
    entry: TcgtrackingCatalogEntry,
  ): TcgtrackingSameNamePrimaryCard | undefined => {
    const index = sameNamePrimaryIndexByBaseName?.get(
      baseCardNameKey(comparableProductName(config, entry.product)),
    );
    if (index === undefined) return undefined;
    const card = primaryCards[index];
    return { name: card.name, data: JSON.parse(card.data) };
  };

  const fallbacks = catalog
    .filter(isMissingFromPrimary)
    .map((entry) =>
      toTcgtrackingFallbackSyncCard(
        entry,
        primarySetOf(entry),
        config,
        sameNamePrimaryCardOf(entry),
      ),
    );
  const fallbackIds = new Set(fallbacks.map((card) => card.id));
  const cardmarketGameId = context.adapter.cardmarket?.gameId;
  if (config.checksCardmarketProductNames && cardmarketGameId !== undefined) {
    await correctCardmarketProducts(
      [...primaryCards, ...fallbacks],
      cardmarketGameId,
      addLog,
      signal,
      (index) => primaries[index]?.sourceCardmarketProductId ?? null,
    );
  }

  const superseded: SyncSourceCard[] = [];
  for (const [cardId, data] of await loadStoredFallbacks(gameKey, lang)) {
    if (fallbackIds.has(cardId)) continue;
    const entry = context.productsById.get(data.product.id);
    if (!entry) continue;
    const key = productKey(config, entry, alignedSets, context.productNumberKeys);
    const supersededByCardId =
      cardIdByProductId.get(data.product.id) ??
      (key ? primaryIdByKey.get(key) : undefined) ??
      "primary";
    const card = toTcgtrackingFallbackSyncCard(
      entry,
      storedPrimarySetOf(data),
      config,
      sameNamePrimaryCardOf(entry),
    );
    superseded.push({
      ...card,
      id: cardId,
      data: JSON.stringify({ ...JSON.parse(card.data), supersededByCardId }),
    });
  }

  addLog(
    `TCGTracking: ${cardIdByProductId.size} cards linked to TCGplayer products, ${fallbacks.length} fallback cards added, ${superseded.length} fallback cards superseded${config.numbering === "per-set" ? `, ${alignedSets.size} sets aligned` : ""}.`,
  );
  for (const card of fallbacks) primaryCards.push(card);
  for (const card of superseded) primaryCards.push(card);
  return primaryCards;
}

export async function fetchOneWithTcgtracking(
  gameKey: string,
  id: string,
  lang: string,
  fetchPrimary: () => Promise<FetchOneResult>,
): Promise<FetchOneResult> {
  const productId = tcgtrackingProductIdOf(id);
  if (productId === null) {
    const result = await fetchPrimary();
    if (!result.card || lang !== "en") return result;
    const context = await loadContext(gameKey, () => {});
    if (!context) return result;
    const sourceCard = withoutLinkData({ ...result.card, id });
    const primary = toPrimaryCard(sourceCard, context, lang);
    const stored = await loadStoredLink(gameKey, lang, id);
    const sourceProductId = primary ? existingProductId(context, primary) : null;
    const sourceEntry = context.productsById.get(sourceProductId ?? -1);
    const acceptsSourceProduct =
      !!primary &&
      !!sourceEntry &&
      !stored.refusedProductIds.includes(sourceEntry.product.id) &&
      (!!context.config.severalCardsShareOneProduct ||
        (stored.productId === null &&
          productNameAgreesWithCard(context.config, primary, sourceEntry.product)));
    const linked = context.config.severalCardsShareOneProduct
      ? ((acceptsSourceProduct ? sourceProductId : null) ??
        productOfPrimaryCardId(context, id)?.id ??
        (context.productsByPrimaryCardId.has(id) ? null : stored.productId))
      : (stored.productId ??
        (acceptsSourceProduct ? sourceProductId : null) ??
        productOfPrimaryCardId(context, id)?.id ??
        null);
    const { id: _id, ...card } = stampLink(
      sourceCard,
      { ...stored, productId: linked },
      context,
    );
    return { ...result, card };
  }

  const urls = [`${TCGTRACKING_API_ROOT}/products/${productId}`];
  const context = await loadContext(gameKey, () => {});
  const entry = context?.productsById.get(productId);
  if (!context || !entry) return { card: null, urls };
  const stored = (await loadStoredFallbacks(gameKey, lang, id)).get(id);
  const fallback = toTcgtrackingFallbackSyncCard(
    entry,
    storedPrimarySetOf(stored),
    context.config,
  );
  const { id: _id, ...card } = stored?.supersededByCardId
    ? {
        ...fallback,
        data: JSON.stringify({
          ...JSON.parse(fallback.data),
          supersededByCardId: stored.supersededByCardId,
        }),
      }
    : fallback;
  return { card, urls };
}
