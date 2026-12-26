import type { DemoDeck, DemoSortGoal, DemoStorageBox } from "../interfaces/landing";

export const GAMES_MARQUEE_MIN_ITEMS = 12;

export const GAMES_MARQUEE_SECONDS_PER_ITEM = 4;

export const GAMES_MARQUEE_KEYBOARD_NUDGE_PX = 160;

export const TWO_SORTERS_IMAGE = {
  src: "/marketing/two-sorters.webp",
  srcSet: "/marketing/two-sorters-small.webp 1000w, /marketing/two-sorters.webp 2400w",
  width: 2400,
  height: 1800,
};

export const DEMO_COUNT_UP_DURATION_MS = 1400;

export const DEMO_COLLECTION_VALUE_HISTORY = [
  1412, 1398, 1430, 1455, 1441, 1470, 1502, 1488, 1515, 1540, 1531, 1562,
  1590, 1574, 1601, 1633, 1620, 1648, 1662, 1655, 1690, 1712, 1704, 1731,
  1748, 1770, 1762, 1781, 1779, 1793.65,
];

export const DEMO_CHART_WIDTH = 320;

export const DEMO_CHART_HEIGHT = 96;

export const MARKETING_CARD_CLASS =
  "flex flex-col rounded-lg bg-card p-6 ring-1 ring-border";

export const MISSING_LANDING_STAT_TEXT = "–";
export const SORTER_BIN_COUNT_TEXT = "11";
export const SORTER_CARDS_PER_HOUR = 1000;

export const CUSTOM_PCB_GROUP_BUY_GOAL_USD = 2000;
export const CUSTOM_PCB_GROUP_BUY_PRE_ORDER_USD = 40;

export const DEMO_SORT_GOALS: readonly DemoSortGoal[] = [
  {
    key: "value",
    piles: [
      { key: "over20", holdsCard: (card) => card.price >= 20 },
      { key: "from5To20", holdsCard: (card) => card.price >= 5 && card.price < 20 },
      { key: "from1To5", holdsCard: (card) => card.price >= 1 && card.price < 5 },
      { key: "under1", holdsCard: (card) => card.price < 1 },
    ],
  },
  {
    key: "color",
    piles: [
      { key: "white", shortLabel: "W", holdsCard: (card) => card.color === "white" },
      { key: "blue", shortLabel: "U", holdsCard: (card) => card.color === "blue" },
      { key: "black", shortLabel: "B", holdsCard: (card) => card.color === "black" },
      { key: "red", shortLabel: "R", holdsCard: (card) => card.color === "red" },
      { key: "green", shortLabel: "G", holdsCard: (card) => card.color === "green" },
      { key: "colorless", shortLabel: "C", holdsCard: (card) => card.color === "colorless" },
    ],
  },
  {
    key: "rarity",
    piles: [
      { key: "mythic", holdsCard: (card) => card.rarity === "mythic" },
      { key: "rare", holdsCard: (card) => card.rarity === "rare" },
      { key: "uncommon", holdsCard: (card) => card.rarity === "uncommon" },
      { key: "common", holdsCard: (card) => card.rarity === "common" },
    ],
  },
];

export const DEMO_SORT_START_DELAY_MS = 1000;
export const DEMO_SORT_CARD_INTERVAL_MS = 150;

export const DEMO_THRESHOLD_MIN_USD = 1;
export const DEMO_THRESHOLD_MAX_USD = 40;
export const DEMO_THRESHOLD_DEFAULT_USD = 5;
export const DEMO_THRESHOLD_BIN = 1;

export const DEMO_STORAGE_BOXES: readonly DemoStorageBox[] = [
  { key: "box1", cardCount: 248 },
  { key: "box2", cardCount: 812 },
  { key: "tradeBox", cardCount: 96 },
];

export const DEMO_DECKS: readonly DemoDeck[] = [
  {
    key: "redWhite",
    cards: [
      { cardId: "lightning-bolt", boxKey: "box2", position: 538 },
      { cardId: "shock", boxKey: "box2", position: 561 },
      { cardId: "swords-to-plowshares", boxKey: "tradeBox", position: 31 },
      { cardId: "serra-angel", boxKey: "box1", position: 62 },
      { cardId: "pacifism", boxKey: "box1", position: 118 },
      { cardId: "ragavan-nimble-pilferer" },
    ],
  },
  {
    key: "blueBlack",
    cards: [
      { cardId: "counterspell", boxKey: "box2", position: 209 },
      { cardId: "brainstorm", boxKey: "box2", position: 214 },
      { cardId: "opt", boxKey: "box1", position: 176 },
      { cardId: "thoughtseize", boxKey: "tradeBox", position: 78 },
      { cardId: "murder", boxKey: "box2", position: 402 },
      { cardId: "dark-ritual", boxKey: "box1", position: 203 },
    ],
  },
  {
    key: "greenRamp",
    cards: [
      { cardId: "llanowar-elves", boxKey: "box2", position: 690 },
      { cardId: "giant-growth", boxKey: "box2", position: 733 },
      { cardId: "sol-ring", boxKey: "tradeBox", position: 12 },
      { cardId: "birds-of-paradise" },
    ],
  },
];

export const DEMO_TRADE_GIVE_CARD_IDS = ["birds-of-paradise", "dark-ritual", "counterspell"] as const;
export const DEMO_TRADE_GET_CARD_IDS = ["thoughtseize", "brainstorm", "sol-ring"] as const;
export const DEMO_TRADE_EVEN_WITHIN_USD = 1;

export const DEMO_TOP_CARD_IDS = [
  "rhystic-study",
  "smothering-tithe",
  "ragavan-nimble-pilferer",
] as const;
