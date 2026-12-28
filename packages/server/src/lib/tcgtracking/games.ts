import {
  GUNDAM_PRODUCT_CARD_NUMBER_TAG_PATTERN,
  POKEMON_BASIC_ENERGY_PREFIX_PATTERN,
  TCGTRACKING_MTG_COLOR_LETTERS,
} from "../constants/tcgtracking";
import {
  sorceryComparableProductName,
  sorceryFoilProducts,
  sorceryPrimaryArtworkKey,
  sorceryProductArtworkKey,
} from "../adapters/sorcery/tcgplayer-products";
import {
  scryfallMainProduct,
  scryfallSeparateFoilProducts,
} from "../adapters/scryfall/tcgplayer-products";
import { onePiecePrintedName } from "../adapters/onepiece/printed-id";
import {
  POKEMON_NON_CARD_PRODUCT_NAME_PATTERN,
  POKEMON_NON_CARD_PRODUCT_RARITIES,
} from "../constants/pokemon";
import { yugiohPrintingKeyOfCard } from "../adapters/yugioh/search";
import {
  yugiohPrimaryShape,
  yugiohProductPrintingKey,
} from "../adapters/yugioh/tcgtracking-products";
import type { GundamCard } from "../interfaces/gundam";
import type { RiftboundCard } from "../interfaces/riftbound";
import type { SorceryCard } from "../interfaces/sorcery";
import type { TcgtrackingGameConfig } from "../interfaces/tcgtracking";
import { collectorNumberKey, pokemonAbbreviatedNameKey } from "./keys";
import {
  gundamPrimaryShape,
  onePiecePrimaryShape,
  pokemonPrimaryShape,
  pokemonProductCardName,
  riftboundPrimaryShape,
} from "./primary-shapes";
import { scryfallTokenPairings } from "../adapters/scryfall/token-pairings";

function gundamRarityKey(rarity: string | null | undefined): string {
  return (rarity ?? "").replace(/\s+/g, "").toUpperCase();
}

export const TCGTRACKING_GAMES: Record<string, TcgtrackingGameConfig> = {
  mtg: {
    numbering: "per-set",
    fallbacks: false,
    primaryCardIdOf: (product) => product.scryfall_id ?? null,
    mainProductOf: scryfallMainProduct,
    finishProductsOf: scryfallSeparateFoilProducts,
    tokenPairingsOf: scryfallTokenPairings,
    prefersPrimaryProductId: true,
    severalCardsShareOneProduct: true,
    colorIdentityOf: (colors) =>
      colors.flatMap((color) => {
        const letter = TCGTRACKING_MTG_COLOR_LETTERS[color];
        return letter ? [letter] : [];
      }),
  },
  onepiece: {
    numbering: "global",
    linksCardmarketProducts: true,
    isBasePrinting: (card) => card.id === card.collectorNumber,
    primaryShapedFieldsOf: onePiecePrimaryShape,
    storedNameOf: onePiecePrintedName,
    normalizesFallbackThroughPrimaryAdapter: true,
  },
  gundam: {
    numbering: "global",
    linksCardmarketProducts: true,
    numberKeyOf: (card) => {
      const raw = card.raw as GundamCard;
      return raw.card_number ? collectorNumberKey(raw.card_number) : null;
    },
    isBasePrinting: (card) => {
      const raw = card.raw as GundamCard;
      return !raw.product_id || raw.product_id === raw.card_number;
    },
    productMatchesParallelPrinting: (card, product) => {
      const rarity = gundamRarityKey((card.raw as GundamCard).rarity);
      return rarity.includes("+") && rarity === gundamRarityKey(product.rarity);
    },
    comparableProductName: (name) =>
      name.replace(GUNDAM_PRODUCT_CARD_NUMBER_TAG_PATTERN, ""),
    primaryShapedFieldsOf: gundamPrimaryShape,
    normalizesFallbackThroughPrimaryAdapter: true,
  },
  fab: {
    numbering: "global",
    severalCardsShareOneProduct: true,
    primaryShapedFieldsOf: ({ name }) => ({ card: { name } }),
  },
  pokemon: {
    numbering: "per-set",
    linksCardmarketProducts: true,
    checksCardmarketProductNames: true,
    abbreviatedNameKeyOf: pokemonAbbreviatedNameKey,
    comparableProductName: (name) =>
      name.replace(POKEMON_BASIC_ENERGY_PREFIX_PATTERN, ""),
    primaryShapedFieldsOf: pokemonPrimaryShape,
    storedNameOf: pokemonProductCardName,
    normalizesFallbackThroughPrimaryAdapter: true,
    fallbacksForEveryPrinting: true,
    isNonCardProduct: (product) =>
      POKEMON_NON_CARD_PRODUCT_RARITIES.has(product.rarity ?? "") ||
      POKEMON_NON_CARD_PRODUCT_NAME_PATTERN.test(product.name),
  },
  lorcana: {
    numbering: "per-set",
    primaryShapedFieldsOf: ({ name, collectorNumber }) => ({
      name,
      collector_number: collectorNumber,
    }),
  },
  riftbound: {
    numbering: "per-set",
    checksCardmarketProductNames: true,
    sourcePrintingIdOf: (card) => (card.raw as RiftboundCard).riftbound_id || null,
    primaryShapedFieldsOf: riftboundPrimaryShape,
    normalizesFallbackThroughPrimaryAdapter: true,
  },
  swu: {
    numbering: "per-set",
    primaryShapedFieldsOf: ({ name, collectorNumber }) => ({
      Name: name,
      Number: collectorNumber,
    }),
  },
  grandarchive: {
    numbering: "per-set",
    primaryShapedFieldsOf: ({ name }) => ({ card: { name } }),
  },
  cyberpunk: {
    numbering: "per-set",
    primaryShapedFieldsOf: ({ name, collectorNumber }) => ({
      name,
      print_number: collectorNumber,
    }),
  },
  yugioh: {
    numbering: "global",
    numberKeyOf: yugiohPrintingKeyOfCard,
    productNumberKeyOf: yugiohProductPrintingKey,
    primaryShapedFieldsOf: yugiohPrimaryShape,
    normalizesFallbackThroughPrimaryAdapter: true,
    fallbacksBorrowSameNamePrimaryCard: true,
  },
  sorcery: {
    numbering: "per-set",
    fallbacks: false,
    alignsSetsByName: true,
    numberKeyOf: (card) => sorceryPrimaryArtworkKey(card.raw as SorceryCard),
    productNumberKeyOf: sorceryProductArtworkKey,
    finishProductsOf: sorceryFoilProducts,
    comparableProductName: sorceryComparableProductName,
  },
};

export const GAME_KEYS_PREFERRING_PRIMARY_PRODUCT_ID = Object.entries(TCGTRACKING_GAMES).flatMap(
  ([gameKey, config]) => (config.prefersPrimaryProductId ? [gameKey] : []),
);
