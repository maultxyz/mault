import { z } from "zod";
import { CARD_CONDITIONS } from "../constants/card-condition.constant";
import { CARD_LANGUAGES } from "../constants/card-language.constant";
import { PRICE_LABEL_ROUNDING_MODES } from "../constants/price-labels.constant";
import {
  PRICING_INPUTS,
  PRICING_RULE_ADJUST_PERCENT_MAX,
  PRICING_RULE_ADJUST_PERCENT_MIN,
  PRICING_RULE_FINISHES,
  PRICING_RULE_INPUTS_MAX,
  PRICING_RULE_LISTING_COUNT_MAX,
  PRICING_RULE_MARGIN_PERCENT_MAX,
  PRICING_RULE_MATCH_VALUE_MAX_LENGTH,
  PRICING_RULE_MATCH_VALUES_MAX,
  PRICING_RULE_NAME_MAX_LENGTH,
  PRICING_RULE_PRICE_MAX,
  PRICING_RULE_TREND_PERCENT_MAX,
  PRICING_RULE_TREND_PERCENT_MIN,
  PRICING_RULES_MAX,
} from "../constants/pricing-rules.constant";
import { BULK_SCAN_IDS_MAX } from "../constants/collection-cards.constant";
import { REPRICE_PREVIEW_MAX_ROWS } from "../constants/pricing-rules.constant";
import { formValidationMessage } from "../form-validation";
import type { CardCondition } from "../interfaces/card-condition.interface";

const boundedNumber = (min: number, max: number) =>
  z
    .number({ message: formValidationMessage("valueRequired") })
    .min(min, formValidationMessage("atLeast", { min }))
    .max(max, formValidationMessage("atMost", { max }));

const optionalBound = (min: number, max: number) => boundedNumber(min, max).nullable();

const matchValuesSchema = z
  .array(z.string().trim().min(1).max(PRICING_RULE_MATCH_VALUE_MAX_LENGTH))
  .max(PRICING_RULE_MATCH_VALUES_MAX);

const isOrderedRange = (min: number | null, max: number | null) =>
  min == null || max == null || min <= max;

export const pricingRuleMatchSchema = z
  .object({
    gameKeys: matchValuesSchema,
    collectionGuids: z.array(z.uuid()).max(PRICING_RULE_MATCH_VALUES_MAX),
    setCodes: matchValuesSchema,
    rarities: matchValuesSchema,
    finish: z.enum(PRICING_RULE_FINISHES),
    conditions: z
      .array(z.enum(CARD_CONDITIONS as [CardCondition, ...CardCondition[]]))
      .max(CARD_CONDITIONS.length),
    languages: z.array(z.enum(CARD_LANGUAGES)).max(CARD_LANGUAGES.length),
    minBasePrice: optionalBound(0, PRICING_RULE_PRICE_MAX),
    maxBasePrice: optionalBound(0, PRICING_RULE_PRICE_MAX),
    minListingCount: optionalBound(0, PRICING_RULE_LISTING_COUNT_MAX),
    maxListingCount: optionalBound(0, PRICING_RULE_LISTING_COUNT_MAX),
    trendDays: z.union([z.literal(7), z.literal(30)]),
    minTrendPercent: optionalBound(PRICING_RULE_TREND_PERCENT_MIN, PRICING_RULE_TREND_PERCENT_MAX),
    maxTrendPercent: optionalBound(PRICING_RULE_TREND_PERCENT_MIN, PRICING_RULE_TREND_PERCENT_MAX),
  })
  .refine((match) => isOrderedRange(match.minBasePrice, match.maxBasePrice), {
    message: formValidationMessage("rangeInvalid"),
    path: ["maxBasePrice"],
  })
  .refine((match) => isOrderedRange(match.minListingCount, match.maxListingCount), {
    message: formValidationMessage("rangeInvalid"),
    path: ["maxListingCount"],
  })
  .refine((match) => isOrderedRange(match.minTrendPercent, match.maxTrendPercent), {
    message: formValidationMessage("rangeInvalid"),
    path: ["maxTrendPercent"],
  });

export const pricingRulePriceSchema = z
  .object({
    inputs: z
      .array(z.enum(PRICING_INPUTS))
      .min(1, formValidationMessage("pricingInputsRequired"))
      .max(PRICING_RULE_INPUTS_MAX),
    adjustPercent: boundedNumber(PRICING_RULE_ADJUST_PERCENT_MIN, PRICING_RULE_ADJUST_PERCENT_MAX),
    adjustAmount: boundedNumber(-PRICING_RULE_PRICE_MAX, PRICING_RULE_PRICE_MAX),
    floorInput: z.enum(PRICING_INPUTS).nullable(),
    minPrice: optionalBound(0, PRICING_RULE_PRICE_MAX),
    maxPrice: optionalBound(0, PRICING_RULE_PRICE_MAX),
    minMarginOverCostPercent: optionalBound(PRICING_RULE_ADJUST_PERCENT_MIN, PRICING_RULE_MARGIN_PERCENT_MAX),
    rounding: z.enum(PRICE_LABEL_ROUNDING_MODES),
  })
  .refine((price) => isOrderedRange(price.minPrice, price.maxPrice), {
    message: formValidationMessage("rangeInvalid"),
    path: ["maxPrice"],
  });

export const pricingRuleSchema = z.object({
  id: z.uuid(),
  name: z
    .string()
    .trim()
    .min(1, formValidationMessage("ruleNameRequired"))
    .max(PRICING_RULE_NAME_MAX_LENGTH, formValidationMessage("nameTooLong", { max: PRICING_RULE_NAME_MAX_LENGTH })),
  isEnabled: z.boolean(),
  match: pricingRuleMatchSchema,
  price: pricingRulePriceSchema,
});

export const pricingRulesSchema = z.array(pricingRuleSchema).max(PRICING_RULES_MAX);

export const repriceRequestSchema = z.object({
  collectionGuid: z.uuid().optional(),
  scanIds: z.array(z.uuid()).min(1).max(BULK_SCAN_IDS_MAX).optional(),
  keepScanIds: z.array(z.uuid()).max(REPRICE_PREVIEW_MAX_ROWS).optional(),
  canRunInBackground: z.boolean().optional(),
});

export const repriceRevertRequestSchema = z.object({
  runId: z.uuid(),
  canRunInBackground: z.boolean().optional(),
});

export type RepriceRequest = z.infer<typeof repriceRequestSchema>;
