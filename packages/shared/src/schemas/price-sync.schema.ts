import { z } from "zod";
import { PRICES_SYNCED_MAX_CLOCK_SKEW_MS } from "../constants/price-sync.constant";

export const pricesSyncedRequestSchema = z.object({
  syncedAt: z.iso
    .datetime()
    .refine((value) => Date.parse(value) <= Date.now() + PRICES_SYNCED_MAX_CLOCK_SKEW_MS),
});
