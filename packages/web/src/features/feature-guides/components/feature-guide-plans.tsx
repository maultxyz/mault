import { paidPlansAddingExtras } from "@/features/feature-guides/lib/feature-guide-plans";
import { MARKETING_PAGE_PATHS } from "@/lib/constants/marketing-pages";
import { planLimitValue } from "@/lib/plan-bullets";
import type { FeatureGuidePlansProps } from "@/lib/interfaces/feature-guides";
import { PUBLIC_PLAN_KEYS } from "@magic-vault/shared";
import { IconTag } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function FeatureGuidePlans({ guide, availability }: FeatureGuidePlansProps) {
  const { t, i18n } = useTranslation("features");
  const { configs, maxConnectedSorters, unreleasedPlanKeys } = availability;
  const planName = (plan: (typeof PUBLIC_PLAN_KEYS)[number]) => t(`plans.names.${plan}`);
  const lines: string[] = [];

  if (guide.planFeature && !unreleasedPlanKeys.includes(guide.planFeature)) {
    const { planFeature } = guide;
    const includedPlans = PUBLIC_PLAN_KEYS.filter((plan) => configs[plan].features[planFeature]);
    lines.push(
      includedPlans.length === PUBLIC_PLAN_KEYS.length
        ? t("plans.everyPlan")
        : t("plans.includedOn", {
            plans: new Intl.ListFormat(i18n.language, { type: "conjunction" }).format(
              includedPlans.map(planName),
            ),
          }),
    );
  }

  if (guide.planLimit && !unreleasedPlanKeys.includes(guide.planLimit)) {
    const { planLimit } = guide;
    const limits = PUBLIC_PLAN_KEYS.map((plan) => {
      const limit = planLimitValue(configs[plan], planLimit, maxConnectedSorters);
      const value =
        limit == null ? t("plans.unlimited") : limit.toLocaleString(i18n.language);
      return t("plans.limitValue", { plan: planName(plan), value });
    });
    lines.push(
      t("plans.limitLine", {
        label: t(`plans.limits.${planLimit}`),
        values: limits.join(", "),
      }),
    );
  }

  if (lines.length === 0) {
    lines.push(t("plans.everyPlan"));
  }

  const extraPlans = paidPlansAddingExtras(guide, availability);
  if (extraPlans.length > 0) {
    lines.push(
      t("plans.moreOn", {
        plans: new Intl.ListFormat(i18n.language, { type: "conjunction" }).format(
          extraPlans.map(planName),
        ),
      }),
    );
  }

  return (
    <p className="flex items-start gap-2 text-sm text-foreground/70">
      <IconTag aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
      <span>
        {lines.join(" ")}{" "}
        <Link
          to={MARKETING_PAGE_PATHS.pricing}
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          {t("plans.comparePlans")}
        </Link>
      </span>
    </p>
  );
}
