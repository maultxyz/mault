import type { TcgplayerEditionSubTypes } from "../interfaces/card-search";
export const POKEMON_STANDARD_VARIANT_SIZE = "standard";

export const POKEMON_FINISH_BASE_LABELS: Record<string, string> = {
  holo: "Holo",
  reverse: "Reverse Holo",
};

export const POKEMON_FINISH_PATTERN_LABELS: Record<string, string> = {
  pokeball: "Poké Ball",
  masterball: "Master Ball",
  energy: "Energy Symbol",
  friendball: "Friend Ball",
  duskball: "Dusk Ball",
  loveball: "Love Ball",
  quickball: "Quick Ball",
  "team-rocket": "Team Rocket",
  cosmos: "Cosmos",
  "cracked-ice": "Cracked Ice",
  galaxy: "Galaxy",
  rainbow: "Rainbow",
  gold: "Gold",
  tinsel: "Tinsel",
  mirror: "Mirror",
  starlight: "Starlight",
  league: "League Stamp",
  "player-reward": "Player Rewards Stamp",
  "professor-program": "Professor Program Stamp",
};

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

export const POKEMON_FIRST_EDITION_STAMP_KEY = "1st-edition";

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

export const POKEMON_STAMP_LABELS: Record<string, string> = {
  "1st-edition": "1st Edition",
  "set-logo": "Set Logo",
  "player-rewards-program": "Player Rewards",
  "25th-celebration": "25th Celebration",
  "pre-release": "Prerelease",
  "pokemon-center": "Pokémon Center",
  "pokemon-center-ny": "Pokémon Center NY",
  "professor-program": "Professor Program",
  mcdonalds: "McDonald's",
  "eb-games": "EB Games",
  gamestop: "GameStop",
  "w-promo": "W Promo",
  wotc: "WotC",
  "1st-movie": "1st Movie",
  "1st-movie-inverted": "1st Movie (Inverted)",
  "10th-anniversary": "10th Anniversary",
  "30th-pokeday": "30th Pokémon Day",
  "pokemon-day": "Pokémon Day",
  "pokemon-4-ever": "Pokémon 4Ever",
  "poketour-99": "PokéTour '99",
  "poke-ball-league": "Poké Ball League",
  "d-edition-error": "D Edition Error",
  "1st-edition-error": "1st Edition Error",
  "1st-edition-scratch-error": "1st Edition Scratch Error",
};

export const POKEMON_STAMP_JOINER = " + ";

export const POKEMON_NON_CARD_PRODUCT_RARITIES = new Set(["Code Card"]);
export const POKEMON_NON_CARD_PRODUCT_NAME_PATTERN = /\[Set of \d+\]/i;

export const POKEMON_PLAY_POKEMON_STAMP_SET_NAME = "Prize Pack Series Cards";
export const POKEMON_PLAY_POKEMON_STAMP_PRODUCT_NAME_SQL_PATTERN = "play! ?pok[eé]mon";
