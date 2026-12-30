import type {
  CardCondition,
  CardmarketCondition,
  ConditionMultipliers,
  ConditionScale,
  OrgPricing,
} from "../interfaces/card-condition.interface";
import { DEFAULT_PRICE_SOURCE } from "./price-source.constant";

export const CARD_CONDITIONS: CardCondition[] = ["NM", "LP", "MP", "HP", "DMG"];

export const DEFAULT_CARD_CONDITION: CardCondition = "NM";

export const DEFAULT_CONDITION_MULTIPLIERS: ConditionMultipliers = {
  NM: 100,
  LP: 90,
  MP: 80,
  HP: 70,
  DMG: 60,
};

export const CONDITION_MULTIPLIER_MIN = 0;

export const CONDITION_MULTIPLIER_MAX = 100;

export const DEFAULT_ORG_PRICING: OrgPricing = {
  source: DEFAULT_PRICE_SOURCE,
  conditionMultipliers: DEFAULT_CONDITION_MULTIPLIERS,
};

export const PLAYED_CARD_CONDITIONS: CardCondition[] = CARD_CONDITIONS.filter(
  (condition) => condition !== DEFAULT_CARD_CONDITION,
);

export const CARDMARKET_CONDITIONS: CardmarketCondition[] = ["MT", "NM", "EX", "GD", "LP", "PL", "PO"];

export const CONDITION_SCALES: ConditionScale[] = ["tcgplayer", "cardmarket"];

export const DEFAULT_CONDITION_SCALE: ConditionScale = "tcgplayer";

export const US_CONDITION_OF_CARDMARKET_CONDITION: Record<CardmarketCondition, CardCondition> = {
  MT: "NM",
  NM: "NM",
  EX: "LP",
  GD: "MP",
  LP: "MP",
  PL: "HP",
  PO: "DMG",
};

export const CARDMARKET_CONDITION_OF_US_CONDITION: Record<CardCondition, CardmarketCondition> = {
  NM: "NM",
  LP: "EX",
  MP: "GD",
  HP: "PL",
  DMG: "PO",
};

export const CARDMARKET_CONDITION_EXPORT_LABELS: Record<CardmarketCondition, string> = {
  MT: "Mint",
  NM: "Near Mint",
  EX: "Excellent",
  GD: "Good",
  LP: "Light Played",
  PL: "Played",
  PO: "Poor",
};

export const CARDMARKET_CONDITION_TEXT_PATTERNS: readonly {
  pattern: RegExp;
  condition: CardmarketCondition;
}[] = [
  { pattern: /^(mint|mt|m)$/i, condition: "MT" },
  { pattern: /^(near mint|nm)$/i, condition: "NM" },
  { pattern: /^(excellent|ex)$/i, condition: "EX" },
  { pattern: /^(good|gd)$/i, condition: "GD" },
  { pattern: /^(lightly played|light played|lp)$/i, condition: "LP" },
  { pattern: /^(played|pl)$/i, condition: "PL" },
  { pattern: /^(poor|po)$/i, condition: "PO" },
];

export const CARDMARKET_CONDITION_ACTIVITY_PREFIX = "cardmarket:";
