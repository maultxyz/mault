import { MarketingSectionHeader } from "@/components/marketing-section-header";
import { buttonVariants } from "@/components/ui/button";
import { MARKETING_CONTAINER_CLASS } from "@/lib/constants/marketing-pages";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function LandingCta() {
  const { t } = useTranslation("landing");

  return (
    <section
      className={cn(
        MARKETING_CONTAINER_CLASS,
        "flex flex-col items-center gap-8 pt-6 pb-20 md:pt-10 md:pb-28",
      )}
    >
      <MarketingSectionHeader heading={t("cta.heading")} subtitle={t("cta.subtitle")} />
      <Link
        to="/auth/sign-up"
        className={cn(buttonVariants({ variant: "default", size: "marketing-lg" }))}
      >
        {t("getStartedFree")}
      </Link>
    </section>
  );
}
