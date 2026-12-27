import { MarketingClosingPanel } from "@/components/marketing-closing-panel";
import { MarketingPage } from "@/components/marketing-page";
import { buttonVariants } from "@/components/ui/button";
import { PricingDetails } from "@/features/pricing/components/pricing-details";
import { PricingHero } from "@/features/pricing/components/pricing-hero";
import { usePageMeta } from "@/hooks/use-page-meta";
import { MARKETING_PAGE_PATHS } from "@/lib/constants/marketing-pages";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export default function PricingPage() {
  const { t } = useTranslation("pricing");
  usePageMeta({
    title: t("meta.title"),
    description: t("meta.description"),
    path: MARKETING_PAGE_PATHS.pricing,
  });

  return (
    <MarketingPage>
      <PricingHero />
      <PricingDetails />
      <MarketingClosingPanel heading={t("closing.heading")} subtitle={t("closing.subtitle")}>
        <Link
          to="/auth/sign-up"
          className={cn(buttonVariants({ variant: "default", size: "marketing-lg" }))}
        >
          {t("getStarted")}
        </Link>
      </MarketingClosingPanel>
    </MarketingPage>
  );
}
