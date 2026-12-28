import { z } from "zod";
import {
  CSV_EXPORT_COPY_COLUMN_KEYS,
  CSV_EXPORT_TEMPLATE_COLUMNS_MAX,
  CSV_EXPORT_TEMPLATE_FIELD_KEY_MAX_LENGTH,
  CSV_EXPORT_TEMPLATE_HEADER_MAX_LENGTH,
  CSV_EXPORT_TEMPLATE_NAME_MAX_LENGTH,
} from "../constants/csv-export-templates.constant";
import { MARKETPLACE_KEYS } from "../constants/marketplaces.constant";
import { formValidationMessage } from "../form-validation";

const copyColumnKeys: readonly string[] = CSV_EXPORT_COPY_COLUMN_KEYS;

const csvExportTemplateColumnSchema = z
  .object({
    source: z.enum(["copy", "field"]),
    key: z.string().min(1).max(CSV_EXPORT_TEMPLATE_FIELD_KEY_MAX_LENGTH),
    header: z.string().trim().max(CSV_EXPORT_TEMPLATE_HEADER_MAX_LENGTH).nullable(),
  })
  .refine((column) => column.source === "field" || copyColumnKeys.includes(column.key));

export const csvExportTemplateInputSchema = z.object({
  name: z.string().trim().min(1).max(CSV_EXPORT_TEMPLATE_NAME_MAX_LENGTH),
  gameGuid: z.string().uuid(),
  marketplace: z.enum(MARKETPLACE_KEYS).nullable().optional(),
  columns: z.array(csvExportTemplateColumnSchema).min(1).max(CSV_EXPORT_TEMPLATE_COLUMNS_MAX),
});

export const csvExportTemplateFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, formValidationMessage("nameRequired"))
    .max(
      CSV_EXPORT_TEMPLATE_NAME_MAX_LENGTH,
      formValidationMessage("nameTooLong", { max: CSV_EXPORT_TEMPLATE_NAME_MAX_LENGTH }),
    ),
  gameGuid: z.string().min(1),
  marketplace: z.enum(MARKETPLACE_KEYS).nullable(),
  columns: z
    .array(
      z.object({
        source: z.enum(["copy", "field"]),
        key: z.string().min(1),
        header: z.string().max(CSV_EXPORT_TEMPLATE_HEADER_MAX_LENGTH),
      }),
    )
    .min(1)
    .max(CSV_EXPORT_TEMPLATE_COLUMNS_MAX),
});
