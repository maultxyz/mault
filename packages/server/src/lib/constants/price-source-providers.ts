import type { PriceSource } from "@magic-vault/shared";
import { applyCardKingdomPrices } from "../card-search/cardkingdom-prices";
import { applyCardmarketPrices } from "../card-search/cardmarket-prices";
import { applyManapoolPrices } from "../card-search/manapool-prices";
import { applyTcgplayerPrices } from "../card-search/tcgplayer-prices";
import type { PriceSourcePriceApplier } from "../interfaces/price-source-providers";

export const PRICE_SOURCE_PRICE_APPLIERS: Record<PriceSource, PriceSourcePriceApplier> = {
  tcgplayer: applyTcgplayerPrices,
  cardmarket: applyCardmarketPrices,
  cardkingdom: applyCardKingdomPrices,
  manapool: applyManapoolPrices,
};
