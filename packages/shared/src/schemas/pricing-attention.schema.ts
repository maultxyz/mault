import { z } from "zod";
import { BULK_SCAN_IDS_MAX } from "../constants/collection-cards.constant";
import { PRICING_ATTENTION_VIEWS } from "../constants/pricing-attention.constant";

export const pricingAttentionViewSchema = z.enum(PRICING_ATTENTION_VIEWS);

export const heldPricesRequestSchema = z.union([
  z.object({
    decision: z.enum(["approve", "keep"]),
    scanIds: z.array(z.uuid()).min(1).max(BULK_SCAN_IDS_MAX),
  }),
  z.object({ decision: z.literal("approve"), heldUpTo: z.iso.datetime() }),
]);

export type HeldPricesRequest = z.infer<typeof heldPricesRequestSchema>;
