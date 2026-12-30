import { GAME_FIELD_TYPES, GAME_KEY_PATTERN } from "@magic-vault/shared";
import type { TFunction } from "i18next";
import { z } from "zod";

export function createGameFormSchema(t: TFunction<"games">) {
  const fieldMetaFormSchema = z.object({
    field: z.string().min(1, t("gameForm.validation.required")),
    label: z.string().min(1, t("gameForm.validation.required")),
    type: z.enum(GAME_FIELD_TYPES),
    path: z.string().min(1, t("gameForm.validation.required")),
    optionsText: z.string().optional(),
    missingCountsAsZero: z.boolean(),
    isDeprecated: z.boolean(),
    originalField: z.string().optional(),
  });

  return z.object({
    key: z
      .string()
      .min(1, t("gameForm.validation.required"))
      .regex(GAME_KEY_PATTERN, t("gameForm.validation.keyFormat")),
    name: z.string().min(1, t("gameForm.validation.required")),
    apiDocsUrl: z
      .string()
      .trim()
      .url(t("gameForm.validation.urlFormat"))
      .optional()
      .or(z.literal("")),
    cardThickness: z.number().positive().nullable(),
    isActive: z.boolean(),
    fieldDefinitions: z
      .array(fieldMetaFormSchema)
      .min(1, t("gameForm.validation.minFields")),
    deprecatedDefaultFields: z.array(z.string()),
  });
}

export type GameFormValues = z.infer<ReturnType<typeof createGameFormSchema>>;
