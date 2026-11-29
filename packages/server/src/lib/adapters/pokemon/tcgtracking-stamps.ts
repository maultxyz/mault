import type { PlayingCard } from "@magic-vault/shared";
import {
  POKEMON_COSMOS_HOLO_PRODUCT_PATTERN,
  POKEMON_STAMP_FINISH_PRODUCT_SUBTYPES,
  POKEMON_STAMP_PRODUCT_FOIL_SUBTYPES,
  POKEMON_STAMP_PRODUCT_SUBTYPES,
  POKEMON_TCGTRACKING_STAMPS_BY_SET_NAME,
} from "../../constants/pokemon";
import type { PokemonCardDetail } from "../../interfaces/pokemon";
import type {
  TcgtrackingCatalogEntry,
  TcgtrackingStampProduct,
} from "../../interfaces/tcgtracking";

export function pokemonTcgtrackingStampProducts({
  product,
  set,
}: TcgtrackingCatalogEntry): TcgtrackingStampProduct[] {
  const stamp = POKEMON_TCGTRACKING_STAMPS_BY_SET_NAME[set.name];
  if (!stamp) return [];
  if (POKEMON_COSMOS_HOLO_PRODUCT_PATTERN.test(product.name)) {
    return [
      {
        stamp,
        isFoil: true,
        productId: product.id,
        subTypes: POKEMON_STAMP_FINISH_PRODUCT_SUBTYPES,
        isFinishProduct: true,
      },
    ];
  }
  return [
    {
      stamp,
      isFoil: false,
      productId: product.id,
      subTypes: POKEMON_STAMP_PRODUCT_SUBTYPES,
      isFinishProduct: false,
    },
    {
      stamp,
      isFoil: true,
      productId: product.id,
      subTypes: POKEMON_STAMP_PRODUCT_FOIL_SUBTYPES,
      isFinishProduct: false,
    },
  ];
}

export function pokemonPrintedSetTotal(card: PlayingCard): number | null {
  const total = (card.raw as PokemonCardDetail | undefined)?.set?.cardCount?.official;
  return typeof total === "number" && total > 0 ? total : null;
}
