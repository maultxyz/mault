import { z } from "zod";
import { BULK_MOVE_RULES_MAX } from "../constants/bulk-move-rules.constant";
import { formValidationMessage } from "../form-validation";
import { countIncompleteRuleConditions } from "../rule-builder";
import { nonEmptyRuleGroupSchema } from "./forms.schema";

export const bulkMoveRulesFormSchema = z.object({
  rules: z
    .array(
      z.object({
        rules: nonEmptyRuleGroupSchema().refine(
          (group) => countIncompleteRuleConditions(group) === 0,
          formValidationMessage("conditionValuesRequired"),
        ),
        target: z.string().min(1, formValidationMessage("moveTargetRequired")),
      }),
    )
    .min(1)
    .max(BULK_MOVE_RULES_MAX),
  fallbackTarget: z.string().min(1),
});

export type BulkMoveRulesFormValues = z.infer<typeof bulkMoveRulesFormSchema>;
