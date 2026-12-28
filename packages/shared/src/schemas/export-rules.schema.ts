import { z } from "zod";
import { EXPORT_RULES_MAX } from "../constants/export-rules.constant";
import { finishedRuleGroupSchema } from "./bulk-move-rules.schema";

export const exportRulesFormSchema = z.object({
  rules: z.array(z.object({ rules: finishedRuleGroupSchema })).min(1).max(EXPORT_RULES_MAX),
});

export type ExportRulesFormValues = z.infer<typeof exportRulesFormSchema>;
