import {
  businessMoneySchema,
  formValidationMessage,
  orderSortCatchAllBin,
  intakeAcceptSchema,
} from "@magic-vault/shared";
import { z } from "zod";

export const buyFinishSchema = z.object({
  payoutMethod: intakeAcceptSchema.shape.payoutMethod,
  totalPaid: businessMoneySchema,
  printReceipt: z.boolean(),
});

export type BuyFinishFormValues = z.infer<typeof buyFinishSchema>;

export const orderBinsSchema = (binCount: number) =>
  z.object({
    bins: z
      .array(
        z.object({
          orderRef: z.string(),
          binNumber: z
            .number(formValidationMessage("wholeNumber"))
            .int(formValidationMessage("wholeNumber"))
            .min(1, formValidationMessage("atLeast", { min: 1 }))
            .max(binCount, formValidationMessage("atMost", { max: binCount }))
            .refine(
              (binNumber) => binNumber !== orderSortCatchAllBin(binCount),
              formValidationMessage("orderBinCatchAll"),
            ),
        }),
      )
      .superRefine((bins, context) => {
        bins.forEach((bin, index) => {
          if (bins.findIndex((other) => other.binNumber === bin.binNumber) !== index) {
            context.addIssue({
              code: "custom",
              path: [index, "binNumber"],
              message: formValidationMessage("orderBinDuplicate"),
            });
          }
        });
      }),
  });

export type OrderBinsFormValues = z.infer<ReturnType<typeof orderBinsSchema>>;
