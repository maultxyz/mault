export type PriceSource = "tcgplayer" | "cardmarket" | "cardkingdom" | "manapool";

export interface PriceChangeSinceScan {
  percentLabel: string;
  direction: "up" | "down";
}

export interface PriceSourceFields {
  price: "price" | "priceEur" | "priceCardKingdom" | "priceManapool";
  priceFoil: "priceFoil" | "priceEurFoil" | "priceCardKingdomFoil" | "priceManapoolFoil";
  currency: string;
  symbol: string;
}

export interface TcgplayerHeadlinePrices {
  price: number | null;
  foilPrice: number | null;
  priceAtScan: number | null;
  foilPriceAtScan: number | null;
  isConditionPrice: boolean;
  isLowestListing: boolean;
  isFoilLowestListing: boolean;
}

export interface CardRegularAndFoilPrices {
  regular: number | null;
  foil: number | null;
}
