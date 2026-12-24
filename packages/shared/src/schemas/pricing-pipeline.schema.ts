import { z } from "zod";
import { buylistConfigDraftSchema } from "./business-forms.schema";
import { conditionMultipliersSchema, priceSourceSchema } from "./forms.schema";
import { pricingRuleSchema, pricingRulesSchema } from "./pricing-rules.schema";

export const pricingPipelineRequestSchema = z.object({
  priceSource: priceSourceSchema,
  conditionMultipliers: conditionMultipliersSchema,
  sell: z.object({ rules: pricingRulesSchema, fallbackRule: pricingRuleSchema }),
  buylist: buylistConfigDraftSchema,
  scanId: z.uuid().nullable(),
  countsInventory: z.boolean(),
});

export type PricingPipelineRequest = z.infer<typeof pricingPipelineRequestSchema>;
