import {
  PRINTING_SCORE_CARD_ID_MAX_LENGTH,
  PRINTING_SCORE_SET_CODE_MAX_LENGTH,
} from "../constants/scanner.constant";
import { z } from "zod";

export const printingChoiceSchema = z.object({
  setCode: z.string().trim().min(1).max(PRINTING_SCORE_SET_CODE_MAX_LENGTH),
  cardId: z.string().trim().min(1).max(PRINTING_SCORE_CARD_ID_MAX_LENGTH),
});

export type PrintingChoiceFormValues = z.infer<typeof printingChoiceSchema>;

export const printingScoreSchema = printingChoiceSchema.extend({
  ocrEnabled: z.boolean(),
  highAccuracyScans: z.boolean(),
});

export type PrintingScoreFormValues = z.infer<typeof printingScoreSchema>;
