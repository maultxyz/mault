import { z } from "zod";
import { REVIEW_AUTO_CHECK_REQUEST_MAX_SCANS } from "../constants/review-auto-check.constant";
import { CARD_EMBEDDING_DIMENSIONS } from "../constants/sync.constant";
import { ocrRegionReadoutsSchema } from "./ocr-readouts.schema";

export const reviewAutoCheckClientInputSchema = z.object({
  scanId: z.uuid(),
  embedding: z.array(z.number()).length(CARD_EMBEDDING_DIMENSIONS).optional(),
  ocrReadouts: ocrRegionReadoutsSchema.optional(),
});

export const reviewAutoCheckRequestSchema = z.object({
  scanIds: z
    .array(z.uuid())
    .min(1)
    .max(REVIEW_AUTO_CHECK_REQUEST_MAX_SCANS),
  clientInputs: z
    .array(reviewAutoCheckClientInputSchema)
    .max(REVIEW_AUTO_CHECK_REQUEST_MAX_SCANS)
    .optional(),
});

export type ReviewAutoCheckClientInput = z.infer<typeof reviewAutoCheckClientInputSchema>;

export type ReviewAutoCheckRequest = z.infer<typeof reviewAutoCheckRequestSchema>;
