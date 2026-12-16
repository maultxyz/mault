import { z } from "zod";
import {
  LABEL_SHEET_TEMPLATE_IDS,
  LABEL_SHEET_TEMPLATES,
} from "../constants/label-sheets.constant";
import {
  PRICE_LABEL_CUSTOM_PRICE_MAX,
  PRICE_LABEL_SOURCES,
} from "../constants/price-labels.constant";
import { formValidationMessage } from "../form-validation";
import type { LabelSheetOptionValues } from "../interfaces/label-sheets.interface";
import { labelsPerSheet } from "../label-sheet";

export const labelSheetOptionsShape = {
  templateId: z.enum(LABEL_SHEET_TEMPLATE_IDS),
  startPosition: z
    .number(formValidationMessage("valueRequired"))
    .int(formValidationMessage("wholeNumber"))
    .min(1, formValidationMessage("atLeast", { min: 1 })),
};

export function refineLabelSheetStartPosition(
  values: LabelSheetOptionValues,
  context: z.RefinementCtx,
) {
  const sheetCapacity = labelsPerSheet(LABEL_SHEET_TEMPLATES[values.templateId]);
  if (values.startPosition > sheetCapacity) {
    context.addIssue({
      code: "custom",
      path: ["startPosition"],
      message: formValidationMessage("atMost", { max: sheetCapacity }),
    });
  }
}

export const priceLabelCustomPriceSchema = z
  .number(formValidationMessage("valueRequired"))
  .min(0, formValidationMessage("atLeast", { min: 0 }))
  .max(
    PRICE_LABEL_CUSTOM_PRICE_MAX,
    formValidationMessage("atMost", { max: PRICE_LABEL_CUSTOM_PRICE_MAX }),
  );

export const priceLabelOptionsSchema = z
  .object({
    source: z.enum(PRICE_LABEL_SOURCES),
    sourceGuid: z.string(),
    deselectedScanIds: z.array(z.string()),
    customPrices: z.record(z.string(), priceLabelCustomPriceSchema),
    showsPrices: z.boolean(),
    showsBarcodes: z.boolean(),
    ...labelSheetOptionsShape,
  })
  .superRefine(refineLabelSheetStartPosition);

export type PriceLabelOptionsFormValues = z.infer<typeof priceLabelOptionsSchema>;

export const priceLabelCustomPriceFormSchema = z.object({
  customPrice: priceLabelCustomPriceSchema.nullable(),
});

export type PriceLabelCustomPriceFormValues = z.infer<typeof priceLabelCustomPriceFormSchema>;
