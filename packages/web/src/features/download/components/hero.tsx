import { MarketingHero } from "@/components/marketing-hero";
import { DownloadButtons } from "@/features/download/components/download-buttons";
import { useClientValue } from "@/hooks/use-client-value";
import { IconDeviceDesktop, IconDeviceDesktopCheck } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function DownloadHero() {
  const { t } = useTranslation("download");
  const isDesktopApp = useClientValue(() => !!window.maultDesktop, false);

  return (
    <MarketingHero
      status={
        <p className="flex items-center gap-2 text-base font-semibold">
          <IconDeviceDesktop aria-hidden className="size-5" />
          {t("hero.productName")}
        </p>
      }
      title={t("hero.title")}
      description={t("hero.description")}
      note={isDesktopApp ? undefined : t("hero.note")}
    >
      {isDesktopApp ? (
        <p className="flex items-start gap-3 rounded-xl bg-primary px-4 py-3 text-base/relaxed text-primary-foreground">
          <IconDeviceDesktopCheck aria-hidden className="mt-0.5 size-5 shrink-0" />
          {t("hero.alreadyInstalled")}
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          <DownloadButtons />
        </div>
      )}
    </MarketingHero>
  );
}
