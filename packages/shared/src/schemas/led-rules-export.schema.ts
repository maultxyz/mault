import { z } from "zod";
import {
  LED_RULE_EVENTS,
  LED_RULE_NAME_MAX_LENGTH,
  LED_RULE_STEPS_MAX,
  LED_RULE_TOTAL_DURATION_MS_MAX,
  LED_RULE_TRIGGERS,
} from "../constants/led-rules.constant";
import { ledRuleTotalDurationMs } from "../led-rules";
import { binRuleGroupSchema } from "./bin-rules.schema";
import { ledRuleStepFormSchema } from "./forms.schema";

const exportedLedRuleSchema = z
  .object({
    name: z.string().trim().min(1).max(LED_RULE_NAME_MAX_LENGTH),
    isEnabled: z.boolean(),
    trigger: z.enum(LED_RULE_TRIGGERS),
    event: z.enum(LED_RULE_EVENTS).nullable(),
    rules: binRuleGroupSchema.nullable(),
    steps: z.array(ledRuleStepFormSchema).min(1).max(LED_RULE_STEPS_MAX),
  })
  .refine((rule) =>
    rule.trigger === "event"
      ? rule.event !== null
      : (rule.rules?.conditions.length ?? 0) > 0,
  )
  .refine((rule) => ledRuleTotalDurationMs(rule.steps) <= LED_RULE_TOTAL_DURATION_MS_MAX);

export const ledRulesExportSchema = z.object({
  formatVersion: z.literal(1),
  gameKey: z.string().nullable(),
  rules: z.array(exportedLedRuleSchema),
});

export type LedRulesExport = z.infer<typeof ledRulesExportSchema>;
