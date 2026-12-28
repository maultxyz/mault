import { z } from "zod";
import {
  ORDER_LINE_QUANTITY_MAX,
  ORDER_LINES_MAX,
  ORDER_NAME_MAX_LENGTH,
} from "../constants/business.constant";
import { CARD_CONDITIONS } from "../constants/card-condition.constant";
import { CSV_IMPORT_NAME_MAX_LENGTH } from "../constants/csv-import.constant";
import { PICK_IMPORT_CREATE_MODES } from "../constants/pick-import.constant";
import { formValidationMessage } from "../form-validation";
import { orderDecklistSchema, salesChannelFieldSchema } from "./business-forms.schema";

const orderLineQuantity = z
  .number(formValidationMessage("wholeNumber"))
  .int(formValidationMessage("wholeNumber"))
  .min(1, formValidationMessage("atLeast", { min: 1 }))
  .max(ORDER_LINE_QUANTITY_MAX, formValidationMessage("atMost", { max: ORDER_LINE_QUANTITY_MAX }));

export const orderEditSchema = z.object({
  name: orderDecklistSchema.shape.name,
  salesChannel: salesChannelFieldSchema.optional(),
  lines: z
    .array(
      z.object({
        name: z.string(),
        setCode: z.string().nullable().optional(),
        setName: z.string().nullable().optional(),
        collectorNumber: z.string().nullable().optional(),
        condition: z.enum(CARD_CONDITIONS).nullable().optional(),
        isFoil: z.boolean().nullable().optional(),
        language: z.string().nullable().optional(),
        unitPrice: z.number().nullable().optional(),
        orderRef: z.string().nullable().optional(),
        quantity: orderLineQuantity,
      }),
    )
    .min(1, formValidationMessage("orderLinesRequired"))
    .max(ORDER_LINES_MAX, formValidationMessage("atMost", { max: ORDER_LINES_MAX })),
  cardsToAdd: z.string(),
});

export type OrderEditFormValues = z.infer<typeof orderEditSchema>;

export const pickImportSchema = z.object({
  text: z.string(),
  createMode: z.enum(PICK_IMPORT_CREATE_MODES),
  salesChannel: salesChannelFieldSchema,
  pickName: z
    .string()
    .max(ORDER_NAME_MAX_LENGTH, formValidationMessage("nameTooLong", { max: ORDER_NAME_MAX_LENGTH })),
  orderNames: z.array(
    z
      .string()
      .max(CSV_IMPORT_NAME_MAX_LENGTH, formValidationMessage("nameTooLong", { max: CSV_IMPORT_NAME_MAX_LENGTH }))
      .optional(),
  ),
});

export type PickImportFormValues = z.infer<typeof pickImportSchema>;
