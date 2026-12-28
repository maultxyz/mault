import { MarketingHero } from "@/components/marketing-hero";
import { buttonVariants } from "@/components/ui/button";
import { PRICING_COMPARISON_ID } from "@/lib/constants/pricing";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function PricingHero() {
  const { t } = useTranslation("pricing");

  return (
    <MarketingHero title={t("hero.title")} description={t("hero.description")}>
      <div className="flex flex-wrap gap-1.5">
        <Link
          to="/auth/sign-up"
          className={cn(buttonVariants({ variant: "default", size: "marketing-lg" }))}
        >
          {t("getStarted")}
        </Link>
        <a
          href={`#${PRICING_COMPARISON_ID}`}
          className={cn(buttonVariants({ variant: "secondary", size: "marketing-lg" }))}
        >
          {t("hero.compare")}
        </a>
      </div>
    </MarketingHero>
  );
}
