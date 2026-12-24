import { PRICING_RULES_HOW_IT_WORKS_STEPS } from "@/lib/constants/business";
import { useTranslation } from "react-i18next";

export function PricingRulesHowItWorks() {
  const { t } = useTranslation("business");
  return (
    <ol aria-label={t("pricingRules.howItWorks.title")} className="grid gap-2 text-sm md:grid-cols-3">
      {PRICING_RULES_HOW_IT_WORKS_STEPS.map((step, index) => (
        <li key={step} className="flex gap-2 rounded-lg bg-foreground/6 p-3">
          <span
            aria-hidden="true"
            className="grid size-5 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground tabular-nums"
          >
            {index + 1}
          </span>
          <span>{t(`pricingRules.howItWorks.${step}`)}</span>
        </li>
      ))}
    </ol>
  );
}
