import { PLAYSET_SIZE_BY_GAME_KEY } from "./constants/set-completion.constant";
import { playsetSizeOf } from "./set-completion";
import {
  DEFAULT_SCAN_RULE_FIELD_LABELS,
  SCAN_RULE_CARD_KINGDOM_BUYLIST_FIELD,
  SCAN_RULE_CARD_KINGDOM_BUYLIST_FIELDS,
  SCAN_RULE_CARD_KINGDOM_BUYLIST_PRICE_FIELD,
  SCAN_RULE_CARD_KINGDOM_GAME_KEYS,
  SCAN_RULE_COLLECTION_COPY_FIELDS,
  SCAN_RULE_COLLECTION_NAME_COPIES_FIELD,
  SCAN_RULE_COLLECTION_PRINTING_COPIES_FIELD,
  SCAN_RULE_COLLECTOR_NUMBER_FIELD,
  SCAN_RULE_COLLECTOR_NUMBER_GAME_KEYS_WITHOUT_NUMBERS,
  SCAN_RULE_COLLECTOR_NUMBER_RELEASED_GAME_KEYS,
  SCAN_RULE_COLLECTOR_NUMBER_OPERATORS,
  SCAN_RULE_FOIL_FIELD,
  SCAN_RULE_FOIL_OPERATORS,
  SCAN_RULE_FOIL_TYPE_FIELD,
  SCAN_RULE_FOIL_TYPE_OPERATORS,
  SCAN_RULE_FOIL_VALUE,
  SCAN_RULE_GAME_FIELD,
  SCAN_RULE_LANGUAGE_FIELD,
  SCAN_RULE_LANGUAGE_OPERATORS,
  SCAN_RULE_STAMP_FIELD,
  SCAN_RULE_STAMP_OPTIONS_BY_GAME_KEY,
  SCAN_RULE_GAME_OPERATORS,
  SCAN_RULE_MARKET_VALUE_FIELD_BY_PRICE_SOURCE,
  SCAN_RULE_MARKET_VALUE_GAME_KEYS_BY_PRICE_SOURCE,
  SCAN_RULE_CARDMARKET_AVG30_FIELD,
  SCAN_RULE_CARDMARKET_AVG7_FIELD,
  SCAN_RULE_CARDMARKET_LOW_FIELD,
  SCAN_RULE_CARD_KINGDOM_STOCK_FIELD,
  SCAN_RULE_PRICE_FIELDS,
  SCAN_RULE_MARKET_VALUE_MANAPOOL_FIELD,
  SCAN_RULE_PRICE_FIGURE_FIELDS,
  SCAN_RULE_PRICE_FIGURE_SOURCE_BY_FIELD,
  SCAN_RULE_RELEASED_PRICE_FIELDS,
  SCAN_RULE_TCGPLAYER_LOW_FIELD,
  SCAN_RULE_MATCH_PERCENT_FIELD,
  SCAN_RULE_MISSING_FROM_PLAYSET_FIELD,
  SCAN_RULE_MISSING_FROM_SET_FIELD,
  SCAN_RULE_NUMERIC_OPERATORS,
  SCAN_RULE_NON_FOIL_VALUE,
  SCAN_RULE_FIELDS,
  SCAN_RULE_ROOT,
} from "./constants/scan-rule-fields.constant";
import { PRICE_SOURCES } from "./constants/price-source.constant";
import type { PriceSource } from "./interfaces/price-source.interface";
import type {
  CardLanguageRuleFieldOptions,
  CollectionCopyCounts,
  ScanRuleFieldLabels,
  ScanRuleState,
} from "./interfaces/scan-rule-fields.interface";
import type {
  BinConfig,
  BinRuleGroup,
  ConditionField,
  FieldMeta,
  FieldOption,
} from "./interfaces/sort-bins.interface";
import { isRuleGroup } from "./interfaces/sort-bins.interface";
import type { PlayingCard } from "./interfaces/card.interface";
import { buildFieldDefinition } from "./game-field-definitions";
import {
  cardKingdomPriceRecordFor,
  cardPriceFor,
  mainPriceAppliesToFinish,
  toCardFinish,
} from "./price-source";
import { isBinCopyRuleField } from "./bin-copy-rules";
import {
  CARD_LANGUAGES,
  LANGUAGE_LABELS,
} from "./constants/card-language.constant";

export function cardMatchPercent(card: object): number | null {
  const { distance, confidence } = card as {
    distance?: unknown;
    confidence?: unknown;
  };
  if (typeof distance !== "number") return null;
  const score = typeof confidence === "number" ? confidence : 1 - distance;
  return Math.max(0, Math.min(100, score * 100));
}

export function cardCollectorNumber(card: object): number | null {
  const { collectorNumber } = card as { collectorNumber?: unknown };
  if (typeof collectorNumber !== "string") return null;
  const digits = collectorNumber.match(/(\d+)\D*$/)?.[1];
  return digits ? Number(digits) : null;
}

export function isScanRuleField(
  field: ConditionField,
  fieldDefinitions: FieldMeta[],
): boolean {
  const meta = fieldDefinitions.find((f) => f.field === field);
  return (
    (SCAN_RULE_FIELDS.includes(field) || isBinCopyRuleField(field)) &&
    !!meta?.path.startsWith(`${SCAN_RULE_ROOT}.`)
  );
}

function priceSourceCoversGame(source: PriceSource, gameKey: string | null | undefined): boolean {
  const gameKeys = SCAN_RULE_MARKET_VALUE_GAME_KEYS_BY_PRICE_SOURCE[source];
  return !gameKeys || (!!gameKey && gameKeys.includes(gameKey));
}

export function scanRuleFieldDefinitions(
  foilTypes: string[],
  gameKey?: string | null,
  labels: ScanRuleFieldLabels = DEFAULT_SCAN_RULE_FIELD_LABELS,
  matchedGameOptions: FieldOption[] = [],
): FieldMeta[] {
  const fields: FieldMeta[] = [
    {
      field: SCAN_RULE_FOIL_FIELD,
      label: labels.foil,
      type: "enum",
      path: `${SCAN_RULE_ROOT}.foil`,
      operators: SCAN_RULE_FOIL_OPERATORS,
      options: [
        { value: SCAN_RULE_FOIL_VALUE, label: labels.foilOption },
        { value: SCAN_RULE_NON_FOIL_VALUE, label: labels.nonFoilOption },
      ],
    },
    {
      field: SCAN_RULE_MATCH_PERCENT_FIELD,
      label: labels.matchPercent,
      type: "numeric",
      path: `${SCAN_RULE_ROOT}.matchPercent`,
      operators: SCAN_RULE_NUMERIC_OPERATORS,
    },
    ...PRICE_SOURCES.filter((source) => priceSourceCoversGame(source, gameKey)).flatMap((source) =>
      [
        SCAN_RULE_MARKET_VALUE_FIELD_BY_PRICE_SOURCE[source],
        ...SCAN_RULE_PRICE_FIGURE_FIELDS.filter(
          (field) => SCAN_RULE_PRICE_FIGURE_SOURCE_BY_FIELD[field] === source,
        ),
      ].map(
        (field): FieldMeta => ({
          field,
          label: labels[field],
          type: "numeric",
          path: `${SCAN_RULE_ROOT}.${field}`,
          operators: SCAN_RULE_NUMERIC_OPERATORS,
        }),
      ),
    ),
  ];
  if (gameKey && SCAN_RULE_CARD_KINGDOM_GAME_KEYS.includes(gameKey)) {
    fields.push(
      buildFieldDefinition({
        field: SCAN_RULE_CARD_KINGDOM_BUYLIST_FIELD,
        label: labels.cardKingdomBuylist ?? DEFAULT_SCAN_RULE_FIELD_LABELS.cardKingdomBuylist,
        type: "boolean",
        path: `${SCAN_RULE_ROOT}.cardKingdomBuylist`,
      }),
      {
        field: SCAN_RULE_CARD_KINGDOM_BUYLIST_PRICE_FIELD,
        label: labels.cardKingdomBuylistPrice ?? DEFAULT_SCAN_RULE_FIELD_LABELS.cardKingdomBuylistPrice,
        type: "numeric",
        path: `${SCAN_RULE_ROOT}.cardKingdomBuylistPrice`,
        operators: SCAN_RULE_NUMERIC_OPERATORS,
      },
    );
  }
  if (foilTypes.length > 0) {
    fields.push({
      field: SCAN_RULE_FOIL_TYPE_FIELD,
      label: labels.foilType,
      type: "enum",
      path: `${SCAN_RULE_ROOT}.foilType`,
      operators: SCAN_RULE_FOIL_TYPE_OPERATORS,
      options: foilTypes.map((type) => ({ value: type, label: type })),
    });
  }
  if (
    gameKey &&
    !SCAN_RULE_COLLECTOR_NUMBER_GAME_KEYS_WITHOUT_NUMBERS.includes(gameKey)
  ) {
    fields.push({
      field: SCAN_RULE_COLLECTOR_NUMBER_FIELD,
      label: labels.collectorNumber,
      type: "numeric",
      path: `${SCAN_RULE_ROOT}.collectorNumber`,
      operators: SCAN_RULE_COLLECTOR_NUMBER_OPERATORS,
    });
  }
  const stampOptions = gameKey
    ? (SCAN_RULE_STAMP_OPTIONS_BY_GAME_KEY[gameKey] ?? [])
    : [];
  if (stampOptions.length > 0) {
    fields.push({
      field: SCAN_RULE_STAMP_FIELD,
      label: labels.stamp ?? DEFAULT_SCAN_RULE_FIELD_LABELS.stamp,
      type: "enum",
      path: `${SCAN_RULE_ROOT}.stamp`,
      operators: SCAN_RULE_FOIL_TYPE_OPERATORS,
      options: stampOptions.map((stamp) => ({ value: stamp, label: stamp })),
    });
  }
  if (matchedGameOptions.length > 0) {
    fields.push({
      field: SCAN_RULE_GAME_FIELD,
      label: labels.game ?? DEFAULT_SCAN_RULE_FIELD_LABELS.game,
      type: "enum",
      path: `${SCAN_RULE_ROOT}.game`,
      operators: SCAN_RULE_GAME_OPERATORS,
      options: matchedGameOptions,
    });
  }
  return fields;
}

export function withScanRuleFields(
  fieldDefinitions: FieldMeta[],
  foilTypes: string[],
  gameKey?: string | null,
  labels?: ScanRuleFieldLabels,
  matchedGameOptions: FieldOption[] = [],
): FieldMeta[] {
  const taken = new Set(fieldDefinitions.map((f) => f.field));
  return [
    ...fieldDefinitions,
    ...scanRuleFieldDefinitions(
      foilTypes,
      gameKey,
      labels,
      matchedGameOptions,
    ).filter(
      (f) => !taken.has(f.field),
    ),
  ];
}

export function isDefaultRuleField(field: ConditionField): boolean {
  return SCAN_RULE_FIELDS.includes(field);
}

export function storableDeprecatedDefaultFields(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((field): field is string => typeof field === "string" && isDefaultRuleField(field)))];
}

export function withDeprecatedDefaultRuleFields(
  fieldDefinitions: FieldMeta[],
  deprecatedDefaultFields: readonly string[] | undefined,
): FieldMeta[] {
  if (!deprecatedDefaultFields?.length) return fieldDefinitions;
  return fieldDefinitions.map((definition) =>
    deprecatedDefaultFields.includes(definition.field) &&
    definition.path.startsWith(`${SCAN_RULE_ROOT}.`)
      ? { ...definition, isDeprecated: true }
      : definition,
  );
}

export function withCollectorNumberRuleFieldWhenReleased(
  fieldDefinitions: FieldMeta[],
  gameKey: string | null | undefined,
  isReleasedForEveryGame: boolean,
): FieldMeta[] {
  if (
    isReleasedForEveryGame ||
    (!!gameKey && SCAN_RULE_COLLECTOR_NUMBER_RELEASED_GAME_KEYS.includes(gameKey))
  )
    return fieldDefinitions;
  return fieldDefinitions.filter(
    (field) => field.field !== SCAN_RULE_COLLECTOR_NUMBER_FIELD,
  );
}

export function withCardKingdomBuylistRuleFieldsWhenReleased(
  fieldDefinitions: FieldMeta[],
  isReleased: boolean,
): FieldMeta[] {
  return isReleased
    ? fieldDefinitions
    : fieldDefinitions.filter((field) => !SCAN_RULE_CARD_KINGDOM_BUYLIST_FIELDS.includes(field.field));
}

export function withPriceSourceRuleFieldsWhenReleased(
  fieldDefinitions: FieldMeta[],
  isReleased: boolean,
): FieldMeta[] {
  return isReleased
    ? fieldDefinitions
    : fieldDefinitions.filter(
        (field) =>
          !SCAN_RULE_PRICE_FIELDS.includes(field.field) ||
          SCAN_RULE_RELEASED_PRICE_FIELDS.includes(field.field),
      );
}

export function withManapoolPriceRuleFieldWhenReleased(
  fieldDefinitions: FieldMeta[],
  isReleased: boolean,
): FieldMeta[] {
  return isReleased
    ? fieldDefinitions
    : fieldDefinitions.filter((field) => field.field !== SCAN_RULE_MARKET_VALUE_MANAPOOL_FIELD);
}

export function collectionCopyRuleFieldDefinitions(
  labels: Partial<ScanRuleFieldLabels> = {},
): FieldMeta[] {
  return [
    {
      field: SCAN_RULE_COLLECTION_NAME_COPIES_FIELD,
      label:
        labels.collectionNameCopies ??
        DEFAULT_SCAN_RULE_FIELD_LABELS.collectionNameCopies,
      type: "numeric",
      path: `${SCAN_RULE_ROOT}.collectionNameCopies`,
      operators: SCAN_RULE_COLLECTOR_NUMBER_OPERATORS,
    },
    {
      field: SCAN_RULE_COLLECTION_PRINTING_COPIES_FIELD,
      label:
        labels.collectionPrintingCopies ??
        DEFAULT_SCAN_RULE_FIELD_LABELS.collectionPrintingCopies,
      type: "numeric",
      path: `${SCAN_RULE_ROOT}.collectionPrintingCopies`,
      operators: SCAN_RULE_COLLECTOR_NUMBER_OPERATORS,
    },
  ];
}

export function withCollectionCopyRuleFields(
  fieldDefinitions: FieldMeta[],
  labels?: Partial<ScanRuleFieldLabels>,
): FieldMeta[] {
  const taken = new Set(fieldDefinitions.map((f) => f.field));
  return [
    ...fieldDefinitions,
    ...collectionCopyRuleFieldDefinitions(labels).filter(
      (f) => !taken.has(f.field),
    ),
  ];
}

function missingFromPlaysetKey(playsetSize: number): string {
  return `missingFromPlaysetOf${playsetSize}`;
}

export function withSetCompletionRuleFields(
  fieldDefinitions: FieldMeta[],
  gameKey: string | null | undefined,
  labels: Pick<ScanRuleFieldLabels, "missingFromSet" | "missingFromPlayset"> = {},
): FieldMeta[] {
  const playsetSize = playsetSizeOf(gameKey);
  const taken = new Set(fieldDefinitions.map((f) => f.field));
  const fields = [
    {
      field: SCAN_RULE_MISSING_FROM_SET_FIELD,
      label: labels.missingFromSet ?? DEFAULT_SCAN_RULE_FIELD_LABELS.missingFromSet,
      key: "missingFromSet",
    },
    ...(playsetSize
      ? [
          {
            field: SCAN_RULE_MISSING_FROM_PLAYSET_FIELD,
            label: labels.missingFromPlayset ?? DEFAULT_SCAN_RULE_FIELD_LABELS.missingFromPlayset,
            key: missingFromPlaysetKey(playsetSize),
          },
        ]
      : []),
  ];
  return [
    ...fieldDefinitions,
    ...fields
      .filter(({ field }) => !taken.has(field))
      .map(({ field, label, key }) =>
        buildFieldDefinition({ field, label, type: "boolean", path: `${SCAN_RULE_ROOT}.${key}` }),
      ),
  ];
}

export function cardLanguageRuleFieldDefinition({
  gameLanguages = [],
  label = DEFAULT_SCAN_RULE_FIELD_LABELS.language,
  unavailableReason,
}: CardLanguageRuleFieldOptions = {}): FieldMeta {
  const languages = gameLanguages.length > 0 ? gameLanguages : CARD_LANGUAGES;
  return {
    field: SCAN_RULE_LANGUAGE_FIELD,
    label,
    type: "enum",
    path: `${SCAN_RULE_ROOT}.language`,
    operators: SCAN_RULE_LANGUAGE_OPERATORS,
    options: languages.map((language) => ({
      value: language,
      label: LANGUAGE_LABELS[language] ?? language,
    })),
    ...(unavailableReason ? { unavailableReason } : {}),
  };
}

export function withCardLanguageRuleField(
  fieldDefinitions: FieldMeta[],
  options?: CardLanguageRuleFieldOptions,
): FieldMeta[] {
  if (fieldDefinitions.some((f) => f.field === SCAN_RULE_LANGUAGE_FIELD)) {
    return fieldDefinitions;
  }
  return [...fieldDefinitions, cardLanguageRuleFieldDefinition(options)];
}

function ruleGroupUsesCollectionCopies(group: BinRuleGroup): boolean {
  return group.conditions.some((item) =>
    isRuleGroup(item)
      ? ruleGroupUsesCollectionCopies(item)
      : SCAN_RULE_COLLECTION_COPY_FIELDS.includes(item.field),
  );
}

export function usesCollectionCopyRules(
  configs: Pick<BinConfig, "rules" | "isDisabled">[],
): boolean {
  return configs.some(
    (config) => !config.isDisabled && ruleGroupUsesCollectionCopies(config.rules),
  );
}

function collectionCopyValues(counts: CollectionCopyCounts | null | undefined) {
  const setCardCopies = counts?.setCard;
  const isMissingFrom = (copies: number) => (setCardCopies == null ? null : setCardCopies <= copies);
  return {
    collectionPrintingCopies: counts?.printing ?? null,
    collectionNameCopies: counts?.name ?? null,
    missingFromSet: isMissingFrom(1),
    ...Object.fromEntries(
      [...new Set(Object.values(PLAYSET_SIZE_BY_GAME_KEY))].map((playsetSize) => [
        missingFromPlaysetKey(playsetSize),
        isMissingFrom(playsetSize),
      ]),
    ),
  };
}

export function withCollectionCopies<T extends object>(
  ruleCard: T,
  counts: CollectionCopyCounts | null,
): T {
  const scan = (ruleCard as Record<string, unknown>)[SCAN_RULE_ROOT];
  if (!scan || typeof scan !== "object") return ruleCard;
  return {
    ...ruleCard,
    [SCAN_RULE_ROOT]: {
      ...scan,
      ...collectionCopyValues(counts),
    },
  };
}

function cardKingdomBuylistValues(
  card: PlayingCard,
  scan: ScanRuleState,
): { cardKingdomBuylist: boolean | null; cardKingdomBuylistPrice: number | null } {
  const record = cardKingdomPriceRecordFor(card, scan);
  return {
    cardKingdomBuylist: record ? (record.isBuying ?? null) : false,
    cardKingdomBuylistPrice: record?.isBuying ? record.buylist : null,
  };
}

function marketValues(card: PlayingCard, scan: ScanRuleState): Record<string, number | null> {
  const finish = { isFoil: scan.isFoil, foilType: scan.foilType, stamp: scan.stamp };
  return {
    ...Object.fromEntries(
      PRICE_SOURCES.map((source) => [
        SCAN_RULE_MARKET_VALUE_FIELD_BY_PRICE_SOURCE[source],
        cardPriceFor(card, finish, source),
      ]),
    ),
    ...priceFigureValues(card, finish),
  };
}

function priceFigureValues(
  card: PlayingCard,
  finish: Parameters<typeof toCardFinish>[0],
): Record<string, number | null> {
  const { isFoil } = toCardFinish(finish);
  const isMainFinish = mainPriceAppliesToFinish(card, finish);
  const tcgplayerRange = isMainFinish ? (isFoil ? card.priceRangeFoil : card.priceRange) : undefined;
  const cardmarket =
    isMainFinish && !(isFoil && card.hasSeveralFoilTypes)
      ? isFoil
        ? card.cardmarketPriceFoil
        : card.cardmarketPrice
      : undefined;
  return {
    [SCAN_RULE_TCGPLAYER_LOW_FIELD]: tcgplayerRange?.low ?? null,
    [SCAN_RULE_CARDMARKET_LOW_FIELD]: cardmarket?.low ?? null,
    [SCAN_RULE_CARDMARKET_AVG7_FIELD]: cardmarket?.avg7 ?? null,
    [SCAN_RULE_CARDMARKET_AVG30_FIELD]: cardmarket?.avg30 ?? null,
    [SCAN_RULE_CARD_KINGDOM_STOCK_FIELD]: cardKingdomPriceRecordFor(card, finish)?.inStock ?? null,
  };
}

export function toRuleCard<T extends object>(card: T, scan: ScanRuleState): T {
  return {
    ...card,
    [SCAN_RULE_ROOT]: {
      foil: scan.isFoil ? SCAN_RULE_FOIL_VALUE : SCAN_RULE_NON_FOIL_VALUE,
      foilType: scan.isFoil ? (scan.foilType ?? "") : "",
      stamp: scan.stamp ?? "",
      matchPercent: cardMatchPercent(card),
      ...marketValues(card as PlayingCard, scan),
      ...cardKingdomBuylistValues(card as PlayingCard, scan),
      collectorNumber: cardCollectorNumber(card),
      game: (card as { gameKey?: unknown }).gameKey ?? "",
      language: (card as { lang?: unknown }).lang ?? "",
      ...collectionCopyValues(scan.collectionCopies),
    },
  };
}
