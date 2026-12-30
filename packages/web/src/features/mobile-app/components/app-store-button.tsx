import { buttonVariants } from "@/components/ui/button";
import { IOS_APP_STORE_URL } from "@/lib/constants/mobile-app";
import { cn } from "@/lib/utils";
import { IconBrandApple } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function AppStoreButton() {
  const { t } = useTranslation(["mobileApp", "common"]);

  return (
    <a
      href={IOS_APP_STORE_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(buttonVariants({ variant: "default", size: "marketing-lg" }))}
    >
      <IconBrandApple aria-hidden />
      {t("hero.appStore")}
      <span className="sr-only">{t("common:publicNav.opensInNewTab")}</span>
    </a>
  );
}
