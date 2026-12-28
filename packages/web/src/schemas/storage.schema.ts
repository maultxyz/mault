import { EMPTY_BIN_NEW_LOCATION } from "@/lib/constants/storage";
import { binLocationChoiceSchema, formValidationMessage } from "@magic-vault/shared";
import { z } from "zod";

export { emptyBinLocationSchema, type EmptyBinLocationFormValues } from "@magic-vault/shared";

export const emptyAllBinsSchema = z
  .object({
    perBin: z.boolean(),
    resetAutoAssignedRules: z.boolean(),
    all: binLocationChoiceSchema,
    bins: z.array(
      binLocationChoiceSchema.extend({ binNumber: z.number().int() }),
    ),
  })
  .superRefine((values, ctx) => {
    const requireName = (
      choice: { locationGuid: string; newName: string },
      path: (string | number)[],
    ) => {
      if (choice.locationGuid === EMPTY_BIN_NEW_LOCATION && !choice.newName) {
        ctx.addIssue({
          code: "custom",
          message: formValidationMessage("nameRequired"),
          path: [...path, "newName"],
        });
      }
    };
    if (values.perBin) {
      values.bins.forEach((bin, index) => requireName(bin, ["bins", index]));
    } else {
      requireName(values.all, ["all"]);
    }
  });

export type EmptyAllBinsFormValues = z.infer<typeof emptyAllBinsSchema>;
