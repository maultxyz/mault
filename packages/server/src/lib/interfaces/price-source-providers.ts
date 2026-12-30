import type { PlayingCard } from "@magic-vault/shared";
import type { CardSearchAdapter } from "./card-search";

export type PriceSourcePriceApplier = <Card extends PlayingCard>(
  adapter: CardSearchAdapter,
  cards: Card[],
) => Promise<Card[]>;
