import { MARKETING_ITEM_TITLE_CLASS } from "@/lib/constants/marketing-pages";
import { buttonVariants } from "@/components/ui/button";
import { PlanBullets } from "@/features/pricing/components/plan-bullets";
import type { PricingPlanCardProps } from "@/lib/interfaces/plan-pricing";
import {
  formatPlanPrice,
  shownPlanPrice,
  yearlySavingsPercent,
} from "@/lib/plan-price";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function PricingPlanCard({
  plan,
  settings,
  maxConnectedSorters,
  prices,
  interval,
  emphasized,
  unreleasedPlanKeys,
  linksToComparison,
}: PricingPlanCardProps) {
  const { t, i18n } = useTranslation("landing");
  const isFree = plan === "free";
  const { price: shownPrice, isYearly: isYearlyPrice } = shownPlanPrice(
    prices,
    interval,
  );
  const yearlySavings = isYearlyPrice
    ? yearlySavingsPercent(prices?.month, prices?.year)
    : null;

  return (
    <div
      className={cn(
        "flex flex-col gap-6 p-6 md:p-8",
        emphasized && "bg-foreground/3",
      )}
    >
      <div>
        <h3
          className={MARKETING_ITEM_TITLE_CLASS}
        >
          {t(`pricing.plans.${plan}.name`)}
        </h3>
        <p className="mt-3 font-heading text-4xl font-semibold tracking-tight">
          {isFree
            ? t("pricing.plans.free.price")
            : shownPrice
              ? formatPlanPrice(shownPrice, i18n.language)
              : "-"}
          {shownPrice && (
            <span className="ml-1 text-sm font-normal tracking-normal text-foreground/70">
              {t(isYearlyPrice ? "pricing.perYear" : "pricing.perMonth")}
            </span>
          )}
        </p>
        {yearlySavings != null && (
          <p className="mt-1 text-sm font-medium text-success-foreground">
            {t("pricing.yearlySavings", { percent: yearlySavings })}
          </p>
        )}
        <p className="mt-2 text-sm text-foreground/75">
          {t(`pricing.plans.${plan}.description`)}
        </p>
      </div>
      <PlanBullets
        settings={settings}
        maxConnectedSorters={maxConnectedSorters}
        unreleasedPlanKeys={unreleasedPlanKeys}
        linksToComparison={linksToComparison}
      />
      <Link
        to="/auth/sign-up"
        className={cn(
          buttonVariants({ variant: emphasized ? "default" : "secondary", size: "marketing-lg" }),
        )}
      >
        {t(`pricing.plans.${plan}.cta`)}
      </Link>
    </div>
  );
}
