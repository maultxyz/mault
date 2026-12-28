import { z } from "zod";
import {
  MARKETPLACE_ADJUST_PERCENT_MAX,
  MARKETPLACE_ADJUST_PERCENT_MIN,
} from "../constants/marketplace-pricing.constant";
import { formValidationMessage } from "../form-validation";

export const marketplacePricingSettingsSchema = z.object({
  adjustPercent: z
    .number({ message: formValidationMessage("percentageRequired") })
    .min(MARKETPLACE_ADJUST_PERCENT_MIN, formValidationMessage("atLeast", { min: MARKETPLACE_ADJUST_PERCENT_MIN }))
    .max(MARKETPLACE_ADJUST_PERCENT_MAX, formValidationMessage("atMost", { max: MARKETPLACE_ADJUST_PERCENT_MAX })),
  sendsAfterReprice: z.boolean(),
});

export const marketplacePricingSchema = z.object({
  tcgplayer: marketplacePricingSettingsSchema,
  manapool: marketplacePricingSettingsSchema,
  cardmarket: marketplacePricingSettingsSchema,
});
