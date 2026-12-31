import type { PlayingCardImage, TokenBack } from "@magic-vault/shared";
import {
  TOKEN_PAIRING_CARDMARKET_NAME_SEPARATOR_PATTERN,
  TOKEN_PAIRING_LAYOUTS,
  TOKEN_PAIRING_NAME_WORDS_TO_IGNORE_PATTERN,
  TOKEN_PAIRING_NUMBER_TAG_PATTERN,
  TOKEN_PAIRING_PRODUCT_NAME_PATTERN,
  TOKEN_PAIRING_PRODUCT_NUMBER_PATTERN,
  TOKEN_PAIRING_RELEASE_WINDOW_MS,
  TOKEN_PAIRING_SET_CODE_PREFIX,
  TOKEN_PAIRING_TAG_PATTERN,
} from "../../constants/token-pairings";
import type { CardmarketProduct } from "../../interfaces/cardmarket";
import type { SyncSourceCard } from "../../interfaces/card-search";
import type { ScryfallApiCard } from "../../interfaces/scryfall";
import type {
  TcgtrackingCatalogEntry,
  TcgtrackingLinkData,
  TcgtrackingProduct,
} from "../../interfaces/tcgtracking";
import type {
  ResolvedTokenPairing,
  TcgtrackingTokenPairing,
  TokenPairingCard,
  TokenPairingSide,
} from "../../interfaces/token-pairings";
import { SCRYFALL_CARD_IMAGE_ROOT } from "../../constants/urls";
import { groupBy } from "../../group-by";
import { cardNameKey, collectorNumberKey } from "../../tcgtracking/keys";

function tokenNameKey(name: string): string {
  return cardNameKey(
    name
      .replace(TOKEN_PAIRING_TAG_PATTERN, " ")
      .replace(TOKEN_PAIRING_NAME_WORDS_TO_IGNORE_PATTERN, " "),
  );
}

function pairingSide(name: string, number: string, productTag: string | undefined): TokenPairingSide {
  const numberKey = collectorNumberKey(number);
  const printedName = name.replace(TOKEN_PAIRING_NUMBER_TAG_PATTERN, "").trim();
  return {
    name: printedName,
    nameKey: tokenNameKey(name),
    numberKey,
    label: `${printedName} (${numberKey})${productTag ? ` ${productTag}` : ""}`,
  };
}

export function parseTokenPairing(
  product: Pick<TcgtrackingProduct, "name" | "number">,
): [TokenPairingSide, TokenPairingSide] | null {
  const names = TOKEN_PAIRING_PRODUCT_NAME_PATTERN.exec(product.name.trim());
  const numbers = TOKEN_PAIRING_PRODUCT_NUMBER_PATTERN.exec(product.number ?? "");
  if (!names || !numbers) return null;
  const sides: [TokenPairingSide, TokenPairingSide] = [
    pairingSide(names[1], numbers[1], names[3]),
    pairingSide(names[2], numbers[2], names[3]),
  ];
  return sides.every((side) => side.nameKey) ? sides : null;
}

function toPairingCard(card: SyncSourceCard): TokenPairingCard | null {
  if (!/"layout":\s*"(?:token|emblem)"/.test(card.data)) return null;
  const raw = JSON.parse(card.data) as ScryfallApiCard & { released_at?: string };
  if (!raw.layout || !TOKEN_PAIRING_LAYOUTS.has(raw.layout) || !raw.collector_number) return null;
  return {
    id: card.id,
    nameKey: tokenNameKey(raw.name),
    numberKey: collectorNumberKey(raw.collector_number),
    setCode: raw.set,
    releasedAt: Date.parse(raw.released_at ?? ""),
    cardmarketId: raw.cardmarket_id ?? null,
  };
}

function onlyCard(cards: TokenPairingCard[]): TokenPairingCard | null {
  return cards.length === 1 ? cards[0] : null;
}

function resolvePairings(
  cards: TokenPairingCard[],
  catalog: TcgtrackingCatalogEntry[],
): ResolvedTokenPairing[] {
  const cardsById = new Map(cards.map((card) => [card.id, card]));
  const cardsByNumberAndName = groupBy(
    cards,
    (card) => `${card.numberKey}|${card.nameKey}`,
  );
  const parsed = catalog.flatMap(({ product, set }) => {
    const sides = parseTokenPairing(product);
    return sides ? [{ product, set, sides }] : [];
  });
  const setCodesByGroup = new Map<number, Set<string>>();
  for (const { product, set } of parsed) {
    const setCodes = setCodesByGroup.get(set.id) ?? new Set<string>();
    if (set.abbreviation) {
      setCodes.add(`${TOKEN_PAIRING_SET_CODE_PREFIX}${set.abbreviation.toLowerCase()}`);
    }
    const front = cardsById.get(product.scryfall_id ?? "");
    if (front) setCodes.add(front.setCode);
    setCodesByGroup.set(set.id, setCodes);
  }
  return parsed.map(({ product, set, sides }) => {
    const publishedAt = Date.parse(set.published_on ?? "");
    const cardOfSide = (side: TokenPairingSide) => {
      const candidates = cardsByNumberAndName.get(`${side.numberKey}|${side.nameKey}`) ?? [];
      const inGroup = candidates.filter((card) => setCodesByGroup.get(set.id)?.has(card.setCode));
      if (inGroup.length > 0) return onlyCard(inGroup);
      return onlyCard(
        candidates.filter(
          (card) => Math.abs(card.releasedAt - publishedAt) <= TOKEN_PAIRING_RELEASE_WINDOW_MS,
        ),
      );
    };
    return {
      productId: product.id,
      groupId: set.id,
      cardmarketId: product.cardmarket_id ?? null,
      sides,
      cards: [
        cardsById.get(product.scryfall_id ?? "") ?? cardOfSide(sides[0]),
        cardOfSide(sides[1]),
      ],
    };
  });
}

function pairedNamesKey(nameKeys: string[]): string {
  return [...nameKeys].sort().join("|");
}

function cardmarketPairedNamesKey(product: CardmarketProduct): string | null {
  const names = product.name.split(TOKEN_PAIRING_CARDMARKET_NAME_SEPARATOR_PATTERN);
  return names.length === 2 ? pairedNamesKey(names.map(tokenNameKey)) : null;
}

function withCheckedCardmarketIds(
  pairings: ResolvedTokenPairing[],
  cardmarketProducts: CardmarketProduct[],
): ResolvedTokenPairing[] {
  const productsById = new Map(cardmarketProducts.map((product) => [product.idProduct, product]));
  const namesKeyOf = (pairing: ResolvedTokenPairing) =>
    pairedNamesKey(pairing.sides.map((side) => side.nameKey));
  const expansionIdsByGroup = new Map<number, Set<number>>();
  const addExpansion = (groupId: number, expansionId: number | null | undefined) => {
    if (expansionId == null) return;
    expansionIdsByGroup.set(
      groupId,
      (expansionIdsByGroup.get(groupId) ?? new Set<number>()).add(expansionId),
    );
  };
  const checked = pairings.map((pairing) => {
    const product = productsById.get(pairing.cardmarketId ?? -1);
    const isSamePairing = !!product && cardmarketPairedNamesKey(product) === namesKeyOf(pairing);
    if (isSamePairing) addExpansion(pairing.groupId, product.idExpansion);
    for (const card of pairing.cards) {
      addExpansion(pairing.groupId, productsById.get(card?.cardmarketId ?? -1)?.idExpansion);
    }
    return isSamePairing ? pairing : { ...pairing, cardmarketId: null };
  });
  const usedIds = new Set(checked.flatMap((pairing) => pairing.cardmarketId ?? []));
  const unusedProductsByNames = groupBy(
    cardmarketProducts.filter((product) => !usedIds.has(product.idProduct)),
    (product) => cardmarketPairedNamesKey(product) ?? "",
  );
  const unlinkedCountByNames = new Map<string, number>();
  const groupNamesKeyOf = (pairing: ResolvedTokenPairing) =>
    `${pairing.groupId}|${namesKeyOf(pairing)}`;
  for (const pairing of checked) {
    if (pairing.cardmarketId !== null) continue;
    const key = groupNamesKeyOf(pairing);
    unlinkedCountByNames.set(key, (unlinkedCountByNames.get(key) ?? 0) + 1);
  }
  return checked.map((pairing) => {
    if (pairing.cardmarketId !== null || unlinkedCountByNames.get(groupNamesKeyOf(pairing)) !== 1) {
      return pairing;
    }
    const expansionIds = expansionIdsByGroup.get(pairing.groupId);
    const candidates = (unusedProductsByNames.get(namesKeyOf(pairing)) ?? []).filter(
      ({ idExpansion }) => idExpansion !== null && expansionIds?.has(idExpansion),
    );
    return candidates.length === 1
      ? { ...pairing, cardmarketId: candidates[0].idProduct }
      : pairing;
  });
}

export async function scryfallTokenPairings(
  sourceCards: SyncSourceCard[],
  catalog: TcgtrackingCatalogEntry[],
  loadCardmarketProducts: () => Promise<CardmarketProduct[]>,
): Promise<Map<string, TcgtrackingTokenPairing[]>> {
  const cards = sourceCards.flatMap((card) => toPairingCard(card) ?? []);
  const resolvedPairings = resolvePairings(cards, catalog).filter((pairing) =>
    pairing.cards.some((card) => card !== null),
  );
  if (resolvedPairings.length === 0) return new Map();
  const pairings = withCheckedCardmarketIds(resolvedPairings, await loadCardmarketProducts());
  const pairingsByCardId = new Map<string, Map<number, TcgtrackingTokenPairing>>();
  for (const { productId, cardmarketId, sides, cards: sideCards } of pairings) {
    sideCards.forEach((card, sideIndex) => {
      if (!card) return;
      const cardPairings =
        pairingsByCardId.get(card.id) ?? new Map<number, TcgtrackingTokenPairing>();
      const backCard = sideCards[1 - sideIndex];
      cardPairings.set(productId, {
        back: sides[1 - sideIndex].label,
        productId,
        ...(cardmarketId === null ? {} : { cardmarketId }),
        ...(backCard ? { backCardId: backCard.id } : {}),
      });
      pairingsByCardId.set(card.id, cardPairings);
    });
  }
  return new Map(
    [...pairingsByCardId].flatMap(([cardId, cardPairings]) => {
      const byBack = groupBy(cardPairings.values(), (pairing) => pairing.back);
      const unambiguous = [...byBack.values()]
        .flatMap((sameBack) => (sameBack.length === 1 ? sameBack : []))
        .sort((a, b) => a.back.localeCompare(b.back, "en", { numeric: true }));
      return unambiguous.length > 0 ? [[cardId, unambiguous] as const] : [];
    }),
  );
}

function scryfallCardImage(cardId: string): PlayingCardImage {
  const path = `front/${cardId[0]}/${cardId[1]}/${cardId}.jpg`;
  return { small: `${SCRYFALL_CARD_IMAGE_ROOT}/small/${path}`, normal: `${SCRYFALL_CARD_IMAGE_ROOT}/normal/${path}` };
}

export function scryfallTokenBacks(raw: unknown): TokenBack[] {
  const pairings = (raw as TcgtrackingLinkData | null | undefined)?.tcgtrackingTokenPairings;
  return (pairings ?? []).map(({ back, productId, cardmarketId, backCardId }) => ({
    name: back,
    tcgplayerProductId: productId,
    ...(cardmarketId ? { cardmarketProductId: cardmarketId } : {}),
    ...(backCardId ? { image: scryfallCardImage(backCardId) } : {}),
  }));
}
