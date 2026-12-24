import { z } from "zod";
import { BULK_SCAN_IDS_MAX } from "../constants/collection-cards.constant";
import {
  PRICE_WARNING_AMOUNT_MAX,
  PRICE_WARNING_AMOUNT_MIN,
  PRICE_WARNING_PERCENT_MAX,
  PRICE_WARNING_PERCENT_MIN,
} from "../constants/price-warnings.constant";
import { formValidationMessage } from "../form-validation";

const boundedNumber = (min: number, max: number) =>
  z
    .number({ message: formValidationMessage("valueRequired") })
    .min(min, formValidationMessage("atLeast", { min }))
    .max(max, formValidationMessage("atMost", { max }));

export const priceWarningSettingsSchema = z
  .object({
    isEnabled: z.boolean(),
    percent: boundedNumber(PRICE_WARNING_PERCENT_MIN, PRICE_WARNING_PERCENT_MAX).nullable(),
    amount: boundedNumber(PRICE_WARNING_AMOUNT_MIN, PRICE_WARNING_AMOUNT_MAX).nullable(),
    minPrice: boundedNumber(0, PRICE_WARNING_AMOUNT_MAX),
    holdsLargeChanges: z.boolean(),
  })
  .refine((settings) => !settings.isEnabled || settings.percent != null || settings.amount != null, {
    message: formValidationMessage("priceWarningLimitRequired"),
    path: ["percent"],
  });

export const priceWarningsReviewedSchema = z.union([
  z.object({ scanIds: z.array(z.uuid()).min(1).max(BULK_SCAN_IDS_MAX) }),
  z.object({ warnedUpTo: z.iso.datetime() }),
]);

export type PriceWarningsReviewedInput = z.infer<typeof priceWarningsReviewedSchema>;
