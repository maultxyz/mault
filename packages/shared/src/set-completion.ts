import { cardFiltersForRequest, countActiveCardFilters } from "./card-filters";
import {
  PLAYSET_SIZE_BY_GAME_KEY,
  SET_COMPLETION_ALL_COLLECTIONS,
  SET_MOST_VALUABLE_MISSING_MAX,
} from "./constants/set-completion.constant";
import { sortRarities } from "./card-swatches";
import type { Collection } from "./interfaces/collections.interface";
import { compareTextInNaturalOrder } from "./natural-text-order";
import type {
  SetCardIdentity,
  SetCardStats,
  SetCardsRequest,
  SetCompletionCard,
  SetCompletionCardQuery,
  SetCompletionGoal,
  SetCompletionListQuery,
  SetCompletionScopeOption,
  SetCompletionScopePicker,
  SetCompletionSummary,
  SetCompletionTotals,
} from "./interfaces/set-completion.interface";

function normalizedText(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase();
}

function withoutFoilMarkAndPadding(number: string): string {
  return number.replace(/★+$/, "").replace(/^0+(?=.)/, "");
}

export function setCardKey({ id, set, collectorNumber, name }: SetCardIdentity): string | null {
  const setCode = normalizedText(set);
  if (!setCode) return null;
  const printedNumber = normalizedText(collectorNumber);
  if (!printedNumber) {
    const cardName = normalizedText(name);
    return cardName ? `${setCode}|name:${cardName}` : null;
  }
  const number = withoutFoilMarkAndPadding(printedNumber);
  const idWithoutVariant = normalizedText(id).split("_")[0];
  const numberEnding = `-${printedNumber}`;
  const originalSet = idWithoutVariant.endsWith(numberEnding)
    ? idWithoutVariant.slice(0, -numberEnding.length)
    : "";
  return originalSet && originalSet !== setCode
    ? `${setCode}|${originalSet}-${number}`
    : `${setCode}|${number}`;
}

const ALL_COLLECTIONS_SCOPE_PREFIX = `${SET_COMPLETION_ALL_COLLECTIONS}:`;

function parseSetCompletionScope(scope: string) {
  const includesAllCollections = scope.startsWith(ALL_COLLECTIONS_SCOPE_PREFIX);
  return {
    includesAllCollections,
    collectionGuid: includesAllCollections ? scope.slice(ALL_COLLECTIONS_SCOPE_PREFIX.length) : scope,
  };
}

export function setCompletionScopeOptions(
  collections: Collection[],
  requestedScope: string | null | undefined,
  activeGuid: string | null | undefined,
): SetCompletionScopeOption[] {
  const collectionsWithSets = collections.filter(({ game, sortsByGame }) => !!game && !sortsByGame);
  const requestedGuid = requestedScope && parseSetCompletionScope(requestedScope).collectionGuid;
  const preferred =
    collectionsWithSets.find(({ guid }) => guid === requestedGuid) ??
    collectionsWithSets.find(({ guid }) => guid === activeGuid);
  const firstOfEachGame = new Map<string, Collection>();
  for (const collection of preferred ? [preferred, ...collectionsWithSets] : collectionsWithSets) {
    const gameKey = collection.game?.key;
    if (gameKey && !firstOfEachGame.has(gameKey)) firstOfEachGame.set(gameKey, collection);
  }
  return [
    ...[...firstOfEachGame.values()].map((collection) => ({
      value: `${ALL_COLLECTIONS_SCOPE_PREFIX}${collection.guid}`,
      collection,
      includesAllCollections: true,
    })),
    ...collectionsWithSets.map((collection) => ({
      value: collection.guid,
      collection,
      includesAllCollections: false,
    })),
  ];
}

export function setCompletionScopePicker(
  options: SetCompletionScopeOption[],
  selected: SetCompletionScopeOption | undefined,
): SetCompletionScopePicker {
  const isOfSelectedGame = ({ collection }: SetCompletionScopeOption) =>
    collection.game?.key === selected?.collection.game?.key;
  const games = options
    .filter(({ includesAllCollections }) => includesAllCollections)
    .sort((left, right) =>
      compareTextInNaturalOrder(left.collection.game?.name ?? "", right.collection.game?.name ?? ""),
    );
  return {
    games,
    selectedGame: selected && games.find(isOfSelectedGame),
    scopes: selected ? options.filter(isOfSelectedGame) : options,
  };
}

export function playsetSizeOf(gameKey: string | null | undefined): number | null {
  return (gameKey && PLAYSET_SIZE_BY_GAME_KEY[gameKey]) || null;
}

export function copiesPerCardFor(goal: SetCompletionGoal, gameKey: string): number {
  return goal === "playset" ? (playsetSizeOf(gameKey) ?? 1) : 1;
}

export function setCompletionApiPath(scope: string): string {
  const { includesAllCollections, collectionGuid } = parseSetCompletionScope(scope);
  const path = `/api/collections/${collectionGuid}/set-completion`;
  return includesAllCollections ? `${path}?scope=${SET_COMPLETION_ALL_COLLECTIONS}` : path;
}

export function setCardsApiPath(
  scope: string,
  setCode: string,
  { search, ownership, sort, goal, filters, page, pageSize }: SetCardsRequest,
): string {
  const [path, scopeParams] = setCompletionApiPath(scope).split("?");
  const params = new URLSearchParams(scopeParams);
  params.set("set", setCode);
  if (search.trim()) params.set("search", search.trim());
  params.set("ownership", ownership);
  params.set("sort", sort);
  if (goal !== "single") params.set("goal", goal);
  if (countActiveCardFilters(filters) > 0) params.set("filters", JSON.stringify(cardFiltersForRequest(filters)));
  params.set("page", String(page));
  params.set("limit", String(pageSize));
  return `${path}/cards?${params}`;
}

export function setCompletionListApiPath(
  scope: string,
  { search, status, sort, goal }: SetCompletionListQuery,
  page: number,
): string {
  const [path, scopeParams] = setCompletionApiPath(scope).split("?");
  const params = new URLSearchParams(scopeParams);
  if (search.trim()) params.set("search", search.trim());
  params.set("status", status);
  params.set("sort", sort);
  if (goal !== "single") params.set("goal", goal);
  params.set("page", String(page));
  return `${path}?${params}`;
}

export function completionPercent(ownedCount: number, cardCount: number): number {
  if (cardCount <= 0) return 0;
  return Math.floor((Math.min(ownedCount, cardCount) * 10_000) / cardCount) / 100;
}

export function formatCompletionPercent(percent: number, language: string): string {
  return new Intl.NumberFormat(language, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(percent);
}

export function isSetComplete({ ownedCount, cardCount }: SetCompletionSummary): boolean {
  return cardCount > 0 && ownedCount >= cardCount;
}

function matchesSetStatus(set: SetCompletionSummary, status: SetCompletionListQuery["status"]): boolean {
  if (status === "complete") return isSetComplete(set);
  if (status === "started") return set.ownedCount > 0 && !isSetComplete(set);
  if (status === "notStarted") return set.ownedCount === 0;
  return true;
}

function compareSets(
  left: SetCompletionSummary,
  right: SetCompletionSummary,
  sort: SetCompletionListQuery["sort"],
): number {
  if (sort === "owned") return right.ownedCount - left.ownedCount;
  if (sort === "missing") {
    const isLeftStarted = left.ownedCount > 0;
    const isRightStarted = right.ownedCount > 0;
    if (isLeftStarted !== isRightStarted) return isLeftStarted ? -1 : 1;
    return left.cardCount - left.ownedCount - (right.cardCount - right.ownedCount);
  }
  if (sort === "completion") {
    return right.ownedCount / Math.max(right.cardCount, 1) - left.ownedCount / Math.max(left.cardCount, 1);
  }
  return 0;
}

export function filterSetCompletions(
  sets: SetCompletionSummary[],
  { search, status, sort }: Omit<SetCompletionListQuery, "goal">,
): SetCompletionSummary[] {
  const needle = normalizedText(search);
  return sets
    .filter(
      (set) =>
        matchesSetStatus(set, status) &&
        (!needle || normalizedText(set.name).includes(needle) || normalizedText(set.code).includes(needle)),
    )
    .sort(
      (left, right) =>
        compareSets(left, right, sort) || compareTextInNaturalOrder(left.name, right.name),
    );
}

export function setCompletionTotals(sets: SetCompletionSummary[]): SetCompletionTotals {
  return {
    setCount: sets.length,
    startedCount: sets.filter((set) => matchesSetStatus(set, "started")).length,
    completeCount: sets.filter(isSetComplete).length,
    cardCount: sumOf(sets.map(({ cardCount }) => cardCount)),
    ownedCardCount: sumOf(sets.map(({ ownedCount }) => ownedCount)),
  };
}

function compareSetCards(
  left: SetCompletionCard,
  right: SetCompletionCard,
  sort: SetCompletionCardQuery["sort"],
): number {
  if (sort === "name") return compareTextInNaturalOrder(left.name, right.name);
  if (sort === "copies") return right.copies - left.copies;
  return 0;
}

export function filterSetCards(
  cards: SetCompletionCard[],
  { search, ownership, sort }: Omit<SetCompletionCardQuery, "goal">,
  copiesPerCard = 1,
  matchingCardIds?: string[],
): SetCompletionCard[] {
  const matching = matchingCardIds && new Set(matchingCardIds);
  const needle = normalizedText(search);
  return cards
    .filter(
      (card) =>
        (ownership === "all" || (ownership === "owned") === card.copies >= copiesPerCard) &&
        (!matching || matching.has(card.cardId)) &&
        (!needle ||
          normalizedText(card.name).includes(needle) ||
          normalizedText(card.collectorNumber).includes(needle)),
    )
    .sort(
      (left, right) =>
        compareSetCards(left, right, sort) ||
        compareTextInNaturalOrder(left.collectorNumber, right.collectorNumber) ||
        compareTextInNaturalOrder(left.name, right.name),
    );
}

function sumOf(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function countedCopies({ copies }: SetCompletionCard, copiesPerCard: number): number {
  return Math.min(copies, copiesPerCard);
}

function copiesPrice(cards: SetCompletionCard[], copiesOf: (card: SetCompletionCard) => number): number {
  return sumOf(cards.map((card) => (card.marketPrice ?? 0) * copiesOf(card)));
}

export function setCardStats(cards: SetCompletionCard[], copiesPerCard = 1): SetCardStats {
  const copiesOwned = (card: SetCompletionCard) => countedCopies(card, copiesPerCard);
  const copiesMissing = (card: SetCompletionCard) => copiesPerCard - copiesOwned(card);
  const missing = cards.filter((card) => copiesMissing(card) > 0);
  const pricedMissing = missing.filter(({ marketPrice }) => marketPrice !== null);
  const cardCount = cards.length * copiesPerCard;
  const ownedCount = sumOf(cards.map(copiesOwned));
  const cardsByRarity = new Map<string, SetCompletionCard[]>();
  for (const card of cards) cardsByRarity.set(card.rarity, [...(cardsByRarity.get(card.rarity) ?? []), card]);
  const rarities = [...cardsByRarity].map(([key, ofRarity]) => ({ key, count: ofRarity.length, ofRarity }));
  return {
    cardCount,
    ownedCount,
    missingCount: cardCount - ownedCount,
    extraCopyCount: sumOf(cards.map((card) => card.copies - copiesOwned(card))),
    percent: completionPercent(ownedCount, cardCount),
    copiesPerCard,
    ownedPrice: copiesPrice(cards, copiesOwned),
    missingPrice: missing.length > 0 && pricedMissing.length === 0 ? null : copiesPrice(missing, copiesMissing),
    totalPrice: copiesPrice(cards, () => copiesPerCard),
    unpricedMissingCount: missing.length - pricedMissing.length,
    mostValuableMissing: pricedMissing
      .sort((left, right) => (right.marketPrice ?? 0) - (left.marketPrice ?? 0))
      .slice(0, SET_MOST_VALUABLE_MISSING_MAX),
    rarities: sortRarities(rarities).map(({ key, ofRarity }) => ({
      rarity: key,
      cardCount: ofRarity.length * copiesPerCard,
      ownedCount: sumOf(ofRarity.map(copiesOwned)),
      missingPrice: copiesPrice(ofRarity, copiesMissing),
    })),
  };
}
