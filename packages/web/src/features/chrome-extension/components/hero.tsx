import { MarketingHero } from "@/components/marketing-hero";
import { GetStartedButton } from "@/features/chrome-extension/components/get-started-button";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export function ChromeExtensionHero() {
  const { t } = useTranslation("chromeExtension");

  return (
    <MarketingHero
      title={t("hero.title")}
      description={t("hero.description")}
      note={
        <>
          <strong className="font-semibold text-foreground">
            {t("hero.productName")} · {t("hero.comingSoon")}
          </strong>
          <br />
          {t("hero.planNote")}
        </>
      }
    >
      <div className="flex flex-wrap gap-1.5">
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
