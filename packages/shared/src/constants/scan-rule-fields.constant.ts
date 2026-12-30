import { FIRST_EDITION_STAMP } from "./yugioh-editions.constant";
import { PRICE_SOURCE_FIELDS, PRICE_SOURCES } from "./price-source.constant";
import { PRICE_SOURCE_DEFINITIONS } from "./price-source-definitions.constant";
import type { PriceSource } from "../interfaces/price-source.interface";
import type {
  ConditionField,
  ConditionOperator,
} from "../interfaces/sort-bins.interface";

export const SCAN_RULE_ROOT = "$scan";

export const SCAN_RULE_FOIL_FIELD = "isFoil";
export const SCAN_RULE_FOIL_TYPE_FIELD = "foilType";
export const SCAN_RULE_MATCH_PERCENT_FIELD = "matchPercent";
export const SCAN_RULE_MARKET_VALUE_USD_FIELD = PRICE_SOURCE_DEFINITIONS.tcgplayer.ruleField;
export const SCAN_RULE_MARKET_VALUE_EUR_FIELD = PRICE_SOURCE_DEFINITIONS.cardmarket.ruleField;
export const SCAN_RULE_MARKET_VALUE_CARD_KINGDOM_FIELD = PRICE_SOURCE_DEFINITIONS.cardkingdom.ruleField;
export const SCAN_RULE_MARKET_VALUE_MANAPOOL_FIELD = PRICE_SOURCE_DEFINITIONS.manapool.ruleField;
export const SCAN_RULE_MARKET_VALUE_FIELD_BY_PRICE_SOURCE = Object.fromEntries(
  PRICE_SOURCES.map((source) => [source, PRICE_SOURCE_DEFINITIONS[source].ruleField]),
) as { [Source in PriceSource]: (typeof PRICE_SOURCE_DEFINITIONS)[Source]["ruleField"] };
export const SCAN_RULE_MARKET_VALUE_FIELDS: ConditionField[] = PRICE_SOURCES.map(
  (source) => SCAN_RULE_MARKET_VALUE_FIELD_BY_PRICE_SOURCE[source],
);
export const SCAN_RULE_TCGPLAYER_LOW_FIELD = "tcgplayerLowUsd";
export const SCAN_RULE_CARDMARKET_LOW_FIELD = "cardmarketLowEur";
export const SCAN_RULE_CARDMARKET_AVG7_FIELD = "cardmarketAvg7Eur";
export const SCAN_RULE_CARDMARKET_AVG30_FIELD = "cardmarketAvg30Eur";
export const SCAN_RULE_CARD_KINGDOM_STOCK_FIELD = "cardKingdomStock";
export const SCAN_RULE_PRICE_FIGURE_SOURCE_BY_FIELD = {
  [SCAN_RULE_TCGPLAYER_LOW_FIELD]: "tcgplayer",
  [SCAN_RULE_CARDMARKET_LOW_FIELD]: "cardmarket",
  [SCAN_RULE_CARDMARKET_AVG7_FIELD]: "cardmarket",
  [SCAN_RULE_CARDMARKET_AVG30_FIELD]: "cardmarket",
  [SCAN_RULE_CARD_KINGDOM_STOCK_FIELD]: "cardkingdom",
} as const satisfies Record<string, PriceSource>;
export const SCAN_RULE_PRICE_FIGURE_FIELDS = Object.keys(
  SCAN_RULE_PRICE_FIGURE_SOURCE_BY_FIELD,
) as (keyof typeof SCAN_RULE_PRICE_FIGURE_SOURCE_BY_FIELD)[];
export const SCAN_RULE_PRICE_FIELDS: ConditionField[] = [
  ...SCAN_RULE_MARKET_VALUE_FIELDS,
  ...SCAN_RULE_PRICE_FIGURE_FIELDS,
];
export const SCAN_RULE_RELEASED_PRICE_FIELDS: ConditionField[] = [
  SCAN_RULE_MARKET_VALUE_USD_FIELD,
  SCAN_RULE_MARKET_VALUE_EUR_FIELD,
];
export const SCAN_RULE_CARD_KINGDOM_BUYLIST_FIELD = "cardKingdomBuylist";
export const SCAN_RULE_CARD_KINGDOM_BUYLIST_PRICE_FIELD = "cardKingdomBuylistPrice";
export const SCAN_RULE_CARD_KINGDOM_BUYLIST_FIELDS: ConditionField[] = [
  SCAN_RULE_CARD_KINGDOM_BUYLIST_FIELD,
  SCAN_RULE_CARD_KINGDOM_BUYLIST_PRICE_FIELD,
];
export const SCAN_RULE_CARD_KINGDOM_GAME_KEYS: string[] = [...PRICE_SOURCE_DEFINITIONS.cardkingdom.gameKeys];
export const SCAN_RULE_MARKET_VALUE_GAME_KEYS_BY_PRICE_SOURCE: Partial<Record<PriceSource, string[]>> = Object.fromEntries(
  PRICE_SOURCES.flatMap((source) => {
    const { gameKeys } = PRICE_SOURCE_DEFINITIONS[source];
    return gameKeys ? [[source, [...gameKeys]]] : [];
  }),
);
export const SCAN_RULE_PRICE_CURRENCY_BY_FIELD: Readonly<Record<string, string>> = {
  ...Object.fromEntries(
    PRICE_SOURCES.map((source) => [
      SCAN_RULE_MARKET_VALUE_FIELD_BY_PRICE_SOURCE[source],
      PRICE_SOURCE_FIELDS[source].currency,
    ]),
  ),
  [SCAN_RULE_TCGPLAYER_LOW_FIELD]: "USD",
  [SCAN_RULE_CARDMARKET_LOW_FIELD]: "EUR",
  [SCAN_RULE_CARDMARKET_AVG7_FIELD]: "EUR",
  [SCAN_RULE_CARDMARKET_AVG30_FIELD]: "EUR",
  [SCAN_RULE_CARD_KINGDOM_BUYLIST_PRICE_FIELD]: "USD",
};
export const SCAN_RULE_COLLECTOR_NUMBER_FIELD = "collectorNumberValue";
export const SCAN_RULE_GAME_FIELD = "scanGame";
export const SCAN_RULE_STAMP_FIELD = "scanStamp";
export const SCAN_RULE_LANGUAGE_FIELD = "scanLanguage";
export const SCAN_RULE_COLLECTION_PRINTING_COPIES_FIELD = "collectionPrintingCopies";
export const SCAN_RULE_COLLECTION_NAME_COPIES_FIELD = "collectionNameCopies";
export const SCAN_RULE_MISSING_FROM_SET_FIELD = "missingFromSet";
export const SCAN_RULE_MISSING_FROM_PLAYSET_FIELD = "missingFromPlayset";
export const SCAN_RULE_COLLECTION_COPY_FIELDS: ConditionField[] = [
  SCAN_RULE_COLLECTION_PRINTING_COPIES_FIELD,
  SCAN_RULE_COLLECTION_NAME_COPIES_FIELD,
  SCAN_RULE_MISSING_FROM_SET_FIELD,
  SCAN_RULE_MISSING_FROM_PLAYSET_FIELD,
];

export const SCAN_RULE_FOIL_VALUE = "foil";
export const SCAN_RULE_NON_FOIL_VALUE = "nonfoil";

export const SCAN_RULE_FOIL_OPERATORS: {
  value: ConditionOperator;
  label: string;
}[] = [
  { value: "equals", label: "is" },
  { value: "not_equals", label: "is not" },
];

export const SCAN_RULE_GAME_OPERATORS = SCAN_RULE_FOIL_OPERATORS;

export const SCAN_RULE_FOIL_TYPE_OPERATORS: {
  value: ConditionOperator;
  label: string;
}[] = [
  { value: "in", label: "is any of" },
  { value: "not_in", label: "is none of" },
  { value: "is_null", label: "is empty" },
  { value: "is_not_null", label: "is not empty" },
];

export const SCAN_RULE_LANGUAGE_OPERATORS = SCAN_RULE_FOIL_TYPE_OPERATORS.filter(
  (operator) => operator.value === "in" || operator.value === "not_in",
);

export const SCAN_RULE_NUMERIC_OPERATORS: {
  value: ConditionOperator;
  label: string;
}[] = [
  { value: "lt", label: "less than" },
  { value: "lte", label: "less than or equal" },
  { value: "gt", label: "greater than" },
  { value: "gte", label: "greater than or equal" },
];

export const SCAN_RULE_COLLECTOR_NUMBER_OPERATORS: {
  value: ConditionOperator;
  label: string;
}[] = [
  { value: "equals", label: "equals" },
  { value: "not_equals", label: "does not equal" },
  ...SCAN_RULE_NUMERIC_OPERATORS,
];

export const SCAN_RULE_COLLECTOR_NUMBER_RELEASED_GAME_KEYS: string[] = ["mtg"];
export const SCAN_RULE_COLLECTOR_NUMBER_GAME_KEYS_WITHOUT_NUMBERS: string[] = ["sorcery"];

export const SCAN_RULE_STAMP_OPTIONS_BY_GAME_KEY: Record<string, string[]> = {
  pokemon: [FIRST_EDITION_STAMP],
};

export const DEFAULT_SCAN_RULE_FIELD_LABELS = {
  foil: "Foil",
  foilType: "Foil type",
  matchPercent: "Match %",
  marketValueUsd: "TCGplayer market (USD)",
  marketValueEur: "Cardmarket trend (EUR)",
  marketValueCardKingdom: "Card Kingdom price (USD)",
  marketValueManapool: "Mana Pool market (USD)",
  tcgplayerLowUsd: "TCGplayer low (USD)",
  cardmarketLowEur: "Cardmarket low (EUR)",
  cardmarketAvg7Eur: "Cardmarket 7-day average (EUR)",
  cardmarketAvg30Eur: "Cardmarket 30-day average (EUR)",
  cardKingdomStock: "Card Kingdom stock",
  cardKingdomBuylist: "On Card Kingdom buylist",
  cardKingdomBuylistPrice: "Card Kingdom buylist price (USD)",
  collectorNumber: "Collector number (numeric)",
  foilOption: "Foil",
  nonFoilOption: "Non-foil",
  game: "Game",
  stamp: "Stamp",
  language: "Language",
  collectionPrintingCopies: "Copies in collection (same printing)",
  collectionNameCopies: "Copies in collection (same name)",
  missingFromSet: "Missing from its set",
  missingFromPlayset: "Missing from its playset",
};

export const SCAN_RULE_FIELDS: ConditionField[] = [
  SCAN_RULE_FOIL_FIELD,
  SCAN_RULE_FOIL_TYPE_FIELD,
  SCAN_RULE_MATCH_PERCENT_FIELD,
  ...SCAN_RULE_PRICE_FIELDS,
  ...SCAN_RULE_CARD_KINGDOM_BUYLIST_FIELDS,
  SCAN_RULE_COLLECTOR_NUMBER_FIELD,
  SCAN_RULE_GAME_FIELD,
  SCAN_RULE_STAMP_FIELD,
  SCAN_RULE_LANGUAGE_FIELD,
  ...SCAN_RULE_COLLECTION_COPY_FIELDS,
];

export const SCAN_RULE_BIN_COPIES_FIELD_PREFIX = "binCopies:";
export const SCAN_RULE_BIN_COPIES_KEY = "binCopies";
export const SCAN_RULE_BIN_COPIES_OPERATORS: {
  value: ConditionOperator;
  label: string;
}[] = [
  ...SCAN_RULE_NUMERIC_OPERATORS,
  { value: "equals", label: "equals" },
  { value: "not_equals", label: "does not equal" },
];
export const DEFAULT_BIN_COPY_RULE_FIELD_LABELS = {
  copies: "Copies in bin",
  samePrinting: "same printing",
  sameName: "same name",
  sameField: (fieldLabel: string) => `same ${fieldLabel}`,
  printing: "Copies in bin with same printing",
  name: "Copies in bin with same name",
  field: (fieldLabel: string) => `Copies in bin with same ${fieldLabel}`,
};
