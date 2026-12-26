import { PricingPanel } from "@/features/business/components/pricing-panel";
import { PRICING_RULE_TEMPLATE_ICONS } from "@/lib/constants/business";
import type { PricingNewRulePanelProps } from "@/lib/interfaces/business";
import { PRICING_RULE_TEMPLATES, pricingRuleTemplateValues } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function PricingNewRulePanel({ ruleDrafts, onAdded }: PricingNewRulePanelProps) {
  const { t } = useTranslation("business");
  return (
    <PricingPanel
      isBoxed={false}
      heading={t("pricingRules.editor.newTitle")}
      description={t("pricingRules.editor.templatesDescription")}
    >
      <ul className="grid gap-2 lg:grid-cols-2">
        {PRICING_RULE_TEMPLATES.map((template) => {
          const TemplateIcon = PRICING_RULE_TEMPLATE_ICONS[template.key];
          const isScratch = template.key === "scratch";
          const title = t(`pricingRules.templates.${template.key}.name`);
          return (
            <li key={template.key}>
              <button
                type="button"
                className="flex h-full w-full items-start gap-3 rounded-lg border bg-card p-3 text-left transition-colors hover:bg-foreground/6 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                onClick={() =>
                  onAdded(
                    ruleDrafts.addRule(
                      pricingRuleTemplateValues(
                        template,
                        isScratch ? t("pricingRules.editor.defaultName") : title,
                      ),
                    ),
                  )
                }
              >
                <TemplateIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-foreground/70" />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-sm font-semibold">{title}</span>
                  <span className="text-xs text-pretty text-foreground/70">
                    {t(`pricingRules.templates.${template.key}.description`)}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </PricingPanel>
  );
}
