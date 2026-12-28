import { z } from "zod";
import {
  CONDITION_NUMERIC_MAX,
  formValidationMessage,
  REPACK_ALLOWED_DUPLICATES_MAX,
  type BinRuleGroup,
} from "@magic-vault/shared";

const ruleGroup = z.custom<BinRuleGroup>((value) => !!value && typeof value === "object" && "conditions" in value);

export const modeSchema = z
  .object({
    mode: z.enum(["rules", "scan-only", "auto-assign", "game-sort", "repack", "alphabet", "order-sort", "chaos"]),
    autoAssignField: z.string().nullable(),
    matchGameKeys: z.array(z.string()),
    scanOnlyMatchedBin: z.number().int(),
    scanOnlyUnmatchedBin: z.number().int(),
    chaosBinSize: z.string().regex(/^\d*$/),
    alphabetIgnoredWordsText: z.string(),
    skipSaving: z.boolean(),
    isResortMode: z.boolean(),
    fillStorageLocationGuids: z.array(z.string()),
    fillStorageLocationBins: z.record(z.string(), z.array(z.number().int())),
  })
  .refine((values) => values.mode !== "auto-assign" || !!values.autoAssignField, { path: ["autoAssignField"] });

export const repackSchema = z.object({
  repackUniqueBy: z.string(),
  repackSiftRules: ruleGroup.nullable(),
  repackSlots: z.array(
    z.object({
      id: z.string(),
      rule: ruleGroup,
      targetCount: z
        .number()
        .int(formValidationMessage("wholeNumber"))
        .min(1, formValidationMessage("atLeast", { min: 1 }))
        .max(CONDITION_NUMERIC_MAX, formValidationMessage("atMost", { max: CONDITION_NUMERIC_MAX }))
        .nullable()
        .refine((targetCount) => targetCount != null, formValidationMessage("valueRequired")),
    }),
  ),
  repackMultiplePacks: z.boolean(),
  repackAllowedDuplicates: z
    .number()
    .int(formValidationMessage("wholeNumber"))
    .min(0, formValidationMessage("atLeast", { min: 0 }))
    .max(REPACK_ALLOWED_DUPLICATES_MAX, formValidationMessage("atMost", { max: REPACK_ALLOWED_DUPLICATES_MAX }))
    .nullable()
    .refine((count) => count != null, formValidationMessage("valueRequired")),
});
