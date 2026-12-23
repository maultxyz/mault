import type { PricingRule } from "@magic-vault/shared";
import {
  EMPTY_PRICING_RULE_MATCH,
  FALLBACK_PRICING_RULE_ID,
  FALLBACK_PRICING_RULE_NAME,
} from "@magic-vault/shared";

export const DEMO_ORG_DEFAULT_NAME = "Copper Lantern Games";
export const DEMO_ORG_RANDOM_SEED = 20261207;
export const DEMO_ORG_HISTORY_DAYS = 120;
export const DEMO_ORG_VALUE_HISTORY_DAYS = 90;
export const DEMO_ORG_SALES_DAYS = 90;
export const DEMO_ORG_CARDS_STILL_IN_BINS_DAYS = 4;
export const DEMO_ORG_INSERT_BATCH_SIZE = 500;
export const DEMO_ORG_CANDIDATE_PRINTINGS_PER_NAME = 8;
export const DEMO_ORG_BULK_CANDIDATES_PER_SET = 60;
export const DEMO_ORG_DEVICE_NAME = "Counter sorter";
export const DEMO_ORG_MODULE_COUNT = 3;
export const DEMO_ORG_PRICE_SOURCE = "tcgplayer";
export const DEMO_ORG_CURRENCY = "USD";
export const DEMO_ORG_PRICE_WARNING_SETTINGS = {
  isEnabled: true,
  percent: 20,
  amount: 10,
  minPrice: 2,
} as const;
export const DEMO_ORG_PRICE_WARNING_CARD_PRICES = { min: 5, max: 150 } as const;
export const DEMO_ORG_PRICE_WARNING_CHANGES = [0.62, 0.34, -0.28, 0.45, -0.22, 0.26, 0.38, -0.31] as const;
export const DEMO_ORG_TRADE_LINK_DAYS = 30;
export const DEMO_ORG_TRADE_LINK_LABEL = "Trade night";
export const DEMO_ORG_FOIL_SHARE = 0.14;
export const DEMO_ORG_UNREVIEWED_CARDS = 6;
export const DEMO_ORG_UNMATCHED_SHARE = 0.015;
export const DEMO_ORG_CARD_SALES = 120;
export const DEMO_ORG_SHOWCASE_CARDS = 40;
export const DEMO_ORG_SCAN_HOURS_UTC = { first: 15, last: 23 } as const;
export const DEMO_ORG_WEEKDAY_SCAN_WEIGHTS = [0.35, 0.8, 1, 1, 1.1, 1.4, 1.6] as const;
export const DEMO_ORG_GROWTH = { start: 0.55, end: 1.45 } as const;
export const DEMO_ORG_VALUE_DRIFT = { start: 0.9, noise: 0.015 } as const;
export const DEMO_ORG_COST_SHARE = { min: 0.4, max: 0.62 } as const;
export const DEMO_ORG_BULK_COST_EACH = 0.02;
export const DEMO_ORG_SALE_MARKUP = { min: 0.95, max: 1.12 } as const;

export const DEMO_ORG_CONDITION_WEIGHTS = [
  { condition: "NM", weight: 0.72 },
  { condition: "LP", weight: 0.18 },
  { condition: "MP", weight: 0.07 },
  { condition: "HP", weight: 0.03 },
] as const;

export const DEMO_ORG_COLLECTIONS = {
  magicSingles: { name: "Magic singles", gameKey: "mtg", copies: 700 },
  pokemonSingles: { name: "Pokémon singles", gameKey: "pokemon", copies: 300 },
  magicBulk: { name: "Magic bulk", gameKey: "mtg", copies: 400 },
} as const;

export const DEMO_ORG_STORAGE_LOCATIONS = {
  showcase: { name: "Showcase case", capacity: 60 },
  rareBinder: { name: "Binder: Rares", capacity: 360 },
  magicBoxes: [
    { name: "Box 1: Magic", capacity: 800 },
    { name: "Box 2: Magic", capacity: 800 },
    { name: "Box 3: Magic", capacity: 800 },
  ],
  pokemonBox: { name: "Box 4: Pokémon", capacity: 800 },
} as const;

export const DEMO_ORG_MTG_NAMES = [
  "Sol Ring", "Rhystic Study", "Smothering Tithe", "Cyclonic Rift", "Demonic Tutor",
  "Vampiric Tutor", "Sheoldred, the Apocalypse", "The One Ring", "Ragavan, Nimble Pilferer",
  "Orcish Bowmasters", "Atraxa, Grand Unifier", "Wrenn and Six",
  "Thoughtseize", "Fatal Push", "Lightning Bolt", "Counterspell", "Swords to Plowshares",
  "Path to Exile", "Teferi's Protection", "Jeweled Lotus", "Mana Vault", "Chrome Mox",
  "Mox Diamond", "Force of Will", "Force of Negation", "Fierce Guardianship", "Deflecting Swat",
  "Deadly Rollick", "Esper Sentinel", "Mystic Remora", "Enlightened Tutor", "Worldly Tutor",
  "Gamble", "Imperial Seal", "Necropotence", "Bolas's Citadel", "Doubling Season",
  "Parallel Lives", "Craterhoof Behemoth", "Avenger of Zendikar", "Seedborn Muse",
  "The Great Henge", "Nature's Lore", "Three Visits", "Farseek", "Arcane Signet",
  "Fellwar Stone", "Lightning Greaves", "Swiftfoot Boots", "Skullclamp", "Esika's Chariot",
  "Ugin, the Spirit Dragon", "Karn Liberated", "Elesh Norn, Mother of Machines", "Grief",
  "Solitude", "Endurance", "Subtlety", "Fury", "Urza's Saga", "Ancient Tomb", "Command Tower",
  "Exotic Orchard", "Fabled Passage", "Polluted Delta", "Flooded Strand", "Scalding Tarn",
  "Misty Rainforest", "Verdant Catacombs", "Windswept Heath", "Bloodstained Mire",
  "Wooded Foothills", "Marsh Flats", "Arid Mesa", "Breeding Pool", "Overgrown Tomb",
  "Watery Grave", "Hallowed Fountain", "Steam Vents", "Blood Crypt", "Stomping Ground",
  "Temple Garden", "Godless Shrine", "Sacred Foundry", "Cavern of Souls", "Field of the Dead",
  "Boseiju, Who Endures", "Otawara, Soaring City",
] as const;

export const DEMO_ORG_POKEMON_NAMES = [
  "Charizard ex", "Pikachu ex", "Mew ex", "Gardevoir ex", "Miraidon ex", "Koraidon ex",
  "Iron Valiant ex", "Roaring Moon ex", "Chien-Pao ex", "Lugia VSTAR", "Giratina VSTAR",
  "Arceus VSTAR", "Umbreon ex", "Sylveon ex", "Espeon ex", "Leafeon ex", "Glaceon ex",
  "Vaporeon ex", "Jolteon ex", "Flareon ex", "Dragapult ex", "Terapagos ex", "Pecharunt ex",
  "Greninja ex", "Bloodmoon Ursaluna ex", "Teal Mask Ogerpon ex", "Gengar ex", "Alakazam ex",
  "Zapdos ex", "Iono", "Arven", "Boss's Orders", "Professor's Research", "Rare Candy",
  "Ultra Ball", "Nest Ball", "Super Rod", "Counter Catcher", "Lillie's Clefairy ex",
  "Erika's Invitation", "Snorlax", "Eevee", "Pikachu", "Charmander", "Bulbasaur", "Squirtle",
] as const;

export const DEMO_ORG_BULK_SET_CODES = ["dsk", "blb", "fdn", "otj"] as const;
export const DEMO_ORG_BULK_RARITIES = ["common", "uncommon"] as const;
export const DEMO_ORG_SKIPPED_RARITIES = ["promo", "special", "bonus"] as const;

export const DEMO_ORG_INTAKE_LOTS = [
  { customerName: "Priya Natarajan", daysAgo: 104, cards: 70, payoutMethod: "cash" },
  { customerName: "Marcus Bell", daysAgo: 71, cards: 55, payoutMethod: "credit" },
  { customerName: "Estate collection", daysAgo: 38, cards: 90, payoutMethod: "cash" },
  { customerName: "Dana Whitfield", daysAgo: 12, cards: 45, payoutMethod: "credit" },
] as const;

export const DEMO_ORG_CASH_OFFER_SHARE = 0.5;
export const DEMO_ORG_CREDIT_OFFER_SHARE = 0.65;

export const DEMO_ORG_ORDERS = [
  { name: "TCGplayer order 260412-7C1D", source: "tcgplayer", lines: 6, isAssignedToOwner: false, byProductId: true },
  { name: "Shopify #1042", source: "shopify", lines: 4, isAssignedToOwner: false, byProductId: false },
  { name: "Friday pickup: Sam", source: "generic", lines: 3, isAssignedToOwner: true, byProductId: false },
] as const;

export const DEMO_ORG_TRADE_OFFERS = [
  { guestName: "Jordan Reyes", guestContact: "jordan.reyes@example.com", note: "Can bring these Friday night.", status: "pending", daysAgo: 0, wanted: 2, offered: 3, cash: null },
  { guestName: "Alex Kim", guestContact: "@alexplays", note: "Open to swapping the fetch for cash too.", status: "pending", daysAgo: 1, wanted: 1, offered: 2, cash: 15 },
  { guestName: "Morgan Ellis", guestContact: "morgan.ellis@example.com", note: null, status: "pending", daysAgo: 2, wanted: 3, offered: 4, cash: null },
  { guestName: "Taylor Brooks", guestContact: "taylor@example.com", note: "Thanks for looking!", status: "declined", daysAgo: 9, wanted: 1, offered: 1, cash: null },
  { guestName: "Casey Nguyen", guestContact: "@caseyn", note: null, status: "accepted", daysAgo: 16, wanted: 2, offered: 2, cash: 10 },
] as const;

export const DEMO_ORG_PRICING_RULES: PricingRule[] = [
  {
    id: "5b1c9b62-4a2f-4e7a-9a51-6d0b7c1e2a01",
    name: "Chase cards match the market",
    isEnabled: true,
    match: { ...EMPTY_PRICING_RULE_MATCH, minBasePrice: 40 },
    price: {
      inputs: ["tcgMarket"],
      adjustPercent: 0,
      adjustAmount: 0,
      floorInput: null,
      minPrice: null,
      maxPrice: null,
      minMarginOverCostPercent: null,
      rounding: "ninetyNine",
    },
  },
  {
    id: "5b1c9b62-4a2f-4e7a-9a51-6d0b7c1e2a02",
    name: "Magic rares 5% under market",
    isEnabled: true,
    match: {
      ...EMPTY_PRICING_RULE_MATCH,
      gameKeys: ["mtg"],
      rarities: ["rare", "mythic"],
      minBasePrice: 2,
    },
    price: {
      inputs: ["tcgMarket"],
      adjustPercent: -5,
      adjustAmount: 0,
      floorInput: "tcgLow",
      minPrice: 1,
      maxPrice: null,
      minMarginOverCostPercent: 20,
      rounding: "quarter",
    },
  },
  {
    id: "5b1c9b62-4a2f-4e7a-9a51-6d0b7c1e2a03",
    name: "Pokémon singles at market",
    isEnabled: true,
    match: { ...EMPTY_PRICING_RULE_MATCH, gameKeys: ["pokemon"] },
    price: {
      inputs: ["tcgMarket"],
      adjustPercent: 0,
      adjustAmount: 0,
      floorInput: null,
      minPrice: 0.25,
      maxPrice: null,
      minMarginOverCostPercent: null,
      rounding: "quarter",
    },
  },
];

export const DEMO_ORG_FALLBACK_PRICING_RULE: PricingRule = {
  id: FALLBACK_PRICING_RULE_ID,
  name: FALLBACK_PRICING_RULE_NAME,
  isEnabled: true,
  match: EMPTY_PRICING_RULE_MATCH,
  price: {
    inputs: ["orgMarket"],
    adjustPercent: 0,
    adjustAmount: 0,
    floorInput: null,
    minPrice: 0.25,
    maxPrice: null,
    minMarginOverCostPercent: null,
    rounding: "quarter",
  },
};
