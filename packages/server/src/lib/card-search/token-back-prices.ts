import type { PlayingCard } from "@magic-vault/shared";
import type { TcgplayerPricing, TcgplayerStampProduct } from "../interfaces/card-search";
import type { TokenBackPriceSource } from "../interfaces/token-back-prices";
import { isRefusedProductId } from "../tcgtracking/refused-products";

export function tcgplayerTokenBackProducts(
  pricing: TcgplayerPricing,
  card: PlayingCard,
): TcgplayerStampProduct[] {
  if (!card.tokenBacks?.length) return [];
  const { price, priceFoil } = pricing.subTypes(card);
  const regularSubTypes = price.filter((subType) => !priceFoil.includes(subType));
  return card.tokenBacks
    .filter((back) => !isRefusedProductId(card.raw, back.tcgplayerProductId))
    .flatMap(({ name, tcgplayerProductId }) => [
      { stamp: name, isFoil: false, productId: tcgplayerProductId, subTypes: regularSubTypes },
      { stamp: name, isFoil: true, productId: tcgplayerProductId, subTypes: priceFoil },
    ]);
}

export function tcgplayerStampProductsOf(
  pricing: TcgplayerPricing,
  card: PlayingCard,
): TcgplayerStampProduct[] {
  return [...(pricing.stampProducts?.(card) ?? []), ...tcgplayerTokenBackProducts(pricing, card)];
}

export function tokenBackProductIds(
  cards: PlayingCard[],
  productIdOf: TokenBackPriceSource<unknown>["productIdOf"],
): number[] {
  return [
    ...new Set(
      cards.flatMap((card) => (card.tokenBacks ?? []).flatMap((back) => productIdOf(back) ?? [])),
    ),
  ];
}

export function withTokenBackPrices<T extends PlayingCard, PriceRecord>(
  card: T,
  source: TokenBackPriceSource<PriceRecord>,
): T {
  const pricedBacks = (card.tokenBacks ?? []).flatMap((back) => {
    const productId = source.productIdOf(back);
    const record = productId == null ? undefined : source.recordFor(productId);
    const prices = record === undefined ? null : source.stampPricesOf(record);
    return prices ? [[back.name, { ...card.stampPrices?.[back.name], ...prices }] as const] : [];
  });
  return pricedBacks.length > 0
    ? { ...card, stampPrices: { ...card.stampPrices, ...Object.fromEntries(pricedBacks) } }
    : card;
}
