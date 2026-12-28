import {
  CARDMARKET_BRACKETED_TEXT_PATTERN,
  CARDMARKET_CARD_LEVEL_PATTERN,
  CARDMARKET_CARD_NAME_TAG_PATTERN,
  CARDMARKET_COLLECTIBLE_PRODUCT_NAME_PATTERN,
} from "./constants/cardmarket-links";
import type { CardmarketProduct } from "./interfaces/cardmarket";
import type { CardmarketCardLink } from "./interfaces/cardmarket-links";
import { baseCardNameKey, cardNameKeysAgree, isMisspellingOfCardName } from "./tcgtracking/keys";

function comparableNameWords(name: string): string {
  return baseCardNameKey(
    name
      .replace(CARDMARKET_BRACKETED_TEXT_PATTERN, (text) =>
        CARDMARKET_CARD_NAME_TAG_PATTERN.test(text) ? text : " ",
      )
      .replace(CARDMARKET_CARD_LEVEL_PATTERN, " "),
  );
}

function exactNameKey(nameWords: string): string {
  return nameWords.replace(/^mega /, "m").replaceAll(" ", "");
}

function isCollectibleOfCard(productName: string, cardName: string): boolean {
  return (
    CARDMARKET_COLLECTIBLE_PRODUCT_NAME_PATTERN.test(productName) &&
    !CARDMARKET_COLLECTIBLE_PRODUCT_NAME_PATTERN.test(cardName)
  );
}

export function correctedCardmarketIds(
  links: CardmarketCardLink[],
  products: CardmarketProduct[],
): Map<string, number | null> {
  const namedProducts = products.map((product) => {
    const nameWords = comparableNameWords(product.name);
    return { ...product, nameWords, nameKey: exactNameKey(nameWords) };
  });
  const productsById = new Map(namedProducts.map((product) => [product.idProduct, product]));
  const matchedProductIds = new Set<number>();
  const expansionIdsBySet = new Map<string, Set<number>>();
  const cardNameKeysBySet = new Map<string, Set<string>>();
  const mismatchedLinks = links.flatMap((link) => {
    const nameWords = comparableNameWords(link.name);
    const nameKey = exactNameKey(nameWords);
    const product = productsById.get(link.cardmarketId);
    if (!product || !nameKey) return [];
    const cardNameKeys = cardNameKeysBySet.get(link.set) ?? new Set<string>();
    cardNameKeysBySet.set(link.set, cardNameKeys.add(nameKey));
    const namesAgree =
      product.nameKey === nameKey ||
      cardNameKeysAgree(nameWords, product.nameWords) ||
      isMisspellingOfCardName(nameWords, product.nameWords);
    if (!namesAgree || isCollectibleOfCard(product.name, link.name)) {
      return [{ ...link, product, namesAgree, nameKey }];
    }
    matchedProductIds.add(product.idProduct);
    if (product.idExpansion !== null) {
      const expansionIds = expansionIdsBySet.get(link.set) ?? new Set<number>();
      expansionIdsBySet.set(link.set, expansionIds.add(product.idExpansion));
    }
    return [];
  });

  const unmatchedProductsByName = new Map<string, CardmarketProduct[]>();
  const mismatchedNameKeys = new Set(mismatchedLinks.map(({ nameKey }) => nameKey));
  for (const product of namedProducts) {
    if (!mismatchedNameKeys.has(product.nameKey) || matchedProductIds.has(product.idProduct)) {
      continue;
    }
    const sameNameProducts = unmatchedProductsByName.get(product.nameKey) ?? [];
    sameNameProducts.push(product);
    unmatchedProductsByName.set(product.nameKey, sameNameProducts);
  }

  const correctedIds = new Map<string, number | null>();
  for (const { key, set, product, namesAgree, nameKey } of mismatchedLinks) {
    const expansionIds = expansionIdsBySet.get(set) ?? new Set([product.idExpansion]);
    const candidates = (unmatchedProductsByName.get(nameKey) ?? []).filter(
      ({ idExpansion }) => idExpansion !== null && expansionIds.has(idExpansion),
    );
    if (candidates.length === 1) {
      correctedIds.set(key, candidates[0].idProduct);
    } else if (
      !namesAgree &&
      (matchedProductIds.has(product.idProduct) ||
        cardNameKeysBySet.get(set)?.has(product.nameKey))
    ) {
      correctedIds.set(key, null);
    }
  }
  return correctedIds;
}
