import { z } from "zod";
import { CARD_CONDITIONS } from "../constants/card-condition.constant";
import { CARD_LANGUAGES } from "../constants/card-language.constant";
import { PRICE_LABEL_ROUNDING_MODES } from "../constants/price-labels.constant";
import {
  PRICING_RULE_ADJUST_DIRECTIONS,
  PRICING_RULE_ADJUST_UNITS,
  PRICING_RULE_LOWER_PERCENT_MAX,
} from "../constants/pricing-rule-form.constant";
import {
  PRICING_INPUTS,
  PRICING_RULE_ADJUST_PERCENT_MAX,
  PRICING_RULE_FINISHES,
  PRICING_RULE_LISTING_COUNT_MAX,
  PRICING_RULE_MARGIN_PERCENT_MAX,
  PRICING_RULE_MATCH_VALUE_MAX_LENGTH,
  PRICING_RULE_MATCH_VALUES_MAX,
  PRICING_RULE_NAME_MAX_LENGTH,
  PRICING_RULE_PRICE_MAX,
  PRICING_RULE_TREND_PERCENT_MAX,
  PRICING_RULE_TREND_PERCENT_MIN,
} from "../constants/pricing-rules.constant";
import { formValidationMessage } from "../form-validation";
import type { CardCondition } from "../interfaces/card-condition.interface";

const bounded = (min: number, max: number) =>
  z
    .number({ message: formValidationMessage("valueRequired") })
    .min(min, formValidationMessage("atLeast", { min }))
    .max(max, formValidationMessage("atMost", { max }));

const optionalBounded = (min: number, max: number) => bounded(min, max).nullable();

const matchValues = z
  .array(z.string().trim().min(1).max(PRICING_RULE_MATCH_VALUE_MAX_LENGTH))
  .max(PRICING_RULE_MATCH_VALUES_MAX);

const isOrdered = (min: number | null, max: number | null) => min == null || max == null || min <= max;
const rangeMessage = { message: formValidationMessage("rangeInvalid") };

export const pricingRuleFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, formValidationMessage("ruleNameRequired"))
      .max(PRICING_RULE_NAME_MAX_LENGTH, formValidationMessage("nameTooLong", { max: PRICING_RULE_NAME_MAX_LENGTH })),
    isEnabled: z.boolean(),
    coversAllCards: z.boolean(),
    gameKey: z.string(),
    collectionGuids: z.array(z.uuid()).max(PRICING_RULE_MATCH_VALUES_MAX),
    setCodes: matchValues,
    rarities: matchValues,
    finish: z.enum(PRICING_RULE_FINISHES),
    conditions: z.array(z.enum(CARD_CONDITIONS as [CardCondition, ...CardCondition[]])),
    languages: z.array(z.enum(CARD_LANGUAGES)),
    minBasePrice: optionalBounded(0, PRICING_RULE_PRICE_MAX),
    maxBasePrice: optionalBounded(0, PRICING_RULE_PRICE_MAX),
    minListingCount: optionalBounded(0, PRICING_RULE_LISTING_COUNT_MAX),
    maxListingCount: optionalBounded(0, PRICING_RULE_LISTING_COUNT_MAX),
    trendDays: z.union([z.literal(7), z.literal(30)]),
    minTrendPercent: optionalBounded(PRICING_RULE_TREND_PERCENT_MIN, PRICING_RULE_TREND_PERCENT_MAX),
    maxTrendPercent: optionalBounded(PRICING_RULE_TREND_PERCENT_MIN, PRICING_RULE_TREND_PERCENT_MAX),
    startFrom: z.enum(PRICING_INPUTS),
    fallbackInputs: z.array(z.enum(PRICING_INPUTS)).max(2),
    adjustDirection: z.enum(PRICING_RULE_ADJUST_DIRECTIONS),
    adjustValue: optionalBounded(0, PRICING_RULE_PRICE_MAX),
    adjustUnit: z.enum(PRICING_RULE_ADJUST_UNITS),
    floorInput: z.enum(PRICING_INPUTS).nullable(),
    minPrice: optionalBounded(0, PRICING_RULE_PRICE_MAX),
    maxPrice: optionalBounded(0, PRICING_RULE_PRICE_MAX),
    minMarginOverCostPercent: optionalBounded(0, PRICING_RULE_MARGIN_PERCENT_MAX),
    rounding: z.enum(PRICE_LABEL_ROUNDING_MODES),
  })
  .superRefine((values, context) => {
    if (values.adjustDirection !== "none") {
      if (values.adjustValue == null || values.adjustValue <= 0) {
        context.addIssue({
          code: "custom",
          path: ["adjustValue"],
          message: formValidationMessage("atLeast", { min: 0.01 }),
        });
      } else if (values.adjustUnit === "percent") {
        const max =
          values.adjustDirection === "lower" ? PRICING_RULE_LOWER_PERCENT_MAX : PRICING_RULE_ADJUST_PERCENT_MAX;
        if (values.adjustValue > max) {
          context.addIssue({
            code: "custom",
            path: ["adjustValue"],
            message: formValidationMessage("atMost", { max }),
          });
        }
      }
    }
    if (values.coversAllCards) return;
    if (!isOrdered(values.minBasePrice, values.maxBasePrice)) {
      context.addIssue({ code: "custom", path: ["maxBasePrice"], ...rangeMessage });
    }
    if (!isOrdered(values.minListingCount, values.maxListingCount)) {
      context.addIssue({ code: "custom", path: ["maxListingCount"], ...rangeMessage });
    }
    if (!isOrdered(values.minTrendPercent, values.maxTrendPercent)) {
      context.addIssue({ code: "custom", path: ["maxTrendPercent"], ...rangeMessage });
    }
  })
  .refine((values) => isOrdered(values.minPrice, values.maxPrice), {
    path: ["maxPrice"],
    ...rangeMessage,
  });

export type PricingRuleFormValues = z.infer<typeof pricingRuleFormSchema>;
