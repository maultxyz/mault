import type { TcgplayerEditionSubTypes } from "../interfaces/card-search";

export const POKEMON_FINISH_SUBTYPES: Record<string, string[]> = {
  holo: ["Holofoil", "Unlimited Holofoil"],
  reverse: ["Reverse Holofoil"],
};

export const POKEMON_NON_HOLO_PRODUCT_NAME_PATTERN = /\(Non-Holo\)/i;

export const POKEMON_NON_FOIL_SUBTYPE = "Normal";

export const POKEMON_SEPARATE_FINISH_PRODUCT_SUBTYPES = [
  POKEMON_NON_FOIL_SUBTYPE,
  "Holofoil",
  "Reverse Holofoil",
];

export const POKEMON_FOIL_TYPES_BY_TCGPLAYER_VARIANT: Record<string, string> = {
  Holofoil: "Holo",
  "Reverse Holofoil": "Reverse Holo",
};

export const POKEMON_FIRST_EDITION_SUBTYPES: Record<string, string[]> = {
  normal: ["1st Edition", "1st Edition Normal"],
  holo: ["1st Edition Holofoil"],
};

export const POKEMON_EDITION_SUBTYPES: TcgplayerEditionSubTypes = {
  firstEdition: {
    price: POKEMON_FIRST_EDITION_SUBTYPES.normal,
    priceFoil: POKEMON_FIRST_EDITION_SUBTYPES.holo,
  },
  unlimited: { price: ["Unlimited"], priceFoil: ["Unlimited Holofoil"] },
};

export const POKEMON_NON_CARD_PRODUCT_RARITIES = new Set(["Code Card"]);
export const POKEMON_NON_CARD_PRODUCT_NAME_PATTERN = /\[Set of \d+\]/i;

export const POKEMON_PLAY_POKEMON_STAMP_SET_NAME = "Prize Pack Series Cards";
export const POKEMON_PLAY_POKEMON_STAMP_PRODUCT_NAME_SQL_PATTERN = "play! ?pok[eé]mon";
