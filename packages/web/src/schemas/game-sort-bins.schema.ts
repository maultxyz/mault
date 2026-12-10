import { formValidationMessage } from "@magic-vault/shared";
import { z } from "zod";

export const gameSortBinsFormSchema = z.object({
  bins: z.array(
    z.object({
      binNumber: z.number().int(),
      gameValue: z.string().min(1, formValidationMessage("valueRequired")),
    }),
  ),
});
