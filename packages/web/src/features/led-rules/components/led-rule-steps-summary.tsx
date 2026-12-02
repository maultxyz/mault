import { LedRuleSwatch } from "@/features/led-rules/components/led-color-picker";
import { ledDurationSeconds, ledStepDescription } from "@/features/led-rules/lib/led-steps";
import type { LedRuleStepsSummaryProps } from "@/lib/interfaces/led-rules";
import { ledRuleTotalDurationMs } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function LedRuleStepsSummary({ steps }: LedRuleStepsSummaryProps) {
  const { t, i18n } = useTranslation("led-rules");
  const [first] = steps;
  if (!first) return null;
  const text =
    steps.length === 1
      ? ledStepDescription(first, t, i18n.language)
      : t("rules.summarySteps", {
          count: steps.length,
          seconds: ledDurationSeconds(ledRuleTotalDurationMs(steps), i18n.language),
        });
  return (
    <p className="flex min-w-0 items-center gap-1.5 text-sm text-foreground/70">
      <span className="flex shrink-0 items-center -space-x-1">
        {steps.map((step, index) => (
          <LedRuleSwatch key={index} color={step.color} />
        ))}
      </span>
      <span className="truncate">{text}</span>
    </p>
  );
}
