import { buttonVariants } from "@/components/ui/button";
import { comparisonGroupId } from "@/features/pricing/lib/plan-comparison";
import type { PricingGroupLinksProps } from "@/lib/interfaces/plan-pricing";
import { useTranslation } from "react-i18next";

export function PricingGroupLinks({ groupKeys }: PricingGroupLinksProps) {
  const { t } = useTranslation("pricing");

  return (
    <nav aria-label={t("comparison.groupLinks")}>
      <ul className="flex flex-wrap gap-1.5">
        {groupKeys.map((groupKey) => (
          <li key={groupKey}>
            <a
              href={`#${comparisonGroupId(groupKey)}`}
              className={buttonVariants({ variant: "secondary" })}
            >
              {t(`comparison.groups.${groupKey}`)}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
