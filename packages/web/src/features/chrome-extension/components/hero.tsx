import { MarketingHero } from "@/components/marketing-hero";
import { GetStartedButton } from "@/features/chrome-extension/components/get-started-button";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { IconBrandChrome } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function ChromeExtensionHero() {
  const { t } = useTranslation("chromeExtension");

  return (
    <MarketingHero
      title={t("hero.title")}
      description={t("hero.description")}
      note={t("hero.planNote")}
      status={
        <div className="flex flex-wrap items-center gap-2 text-base font-semibold">
          <IconBrandChrome aria-hidden className="size-5" />
          {t("hero.productName")}
          <span className="font-normal text-foreground/70">
            {t("hero.comingSoon")}
          </span>
        </div>
      }
    >
      <div className="flex flex-wrap gap-2">
        <GetStartedButton />
        <a
          href="#features"
          className={cn(buttonVariants({ variant: "secondary", size: "marketing-lg" }))}
        >
          {t("hero.seeFeatures")}
        </a>
      </div>
    </MarketingHero>
  );
}
