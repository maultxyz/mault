import { MarketingHero } from "@/components/marketing-hero";
import { AppStoreButton } from "@/features/mobile-app/components/app-store-button";
import { useTranslation } from "react-i18next";

export function MobileAppHero() {
  const { t } = useTranslation("mobileApp");

  return (
    <MarketingHero
      title={t("hero.title")}
      description={t("hero.description")}
      note={t("hero.note")}
    >
      <div className="flex flex-wrap gap-1.5">
        <AppStoreButton />
      </div>
    </MarketingHero>
  );
}
