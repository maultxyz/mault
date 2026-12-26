import { MarketingSection } from "@/components/marketing-section";
import { DESKTOP_DOWNLOADS } from "@/lib/constants/download";
import { useTranslation } from "react-i18next";

export function DownloadInstall() {
  const { t } = useTranslation("download");

  return (
    <MarketingSection
      id="install"
      heading={t("install.title")}
      subtitle={t("install.description")}
    >
      <ul className="grid gap-px overflow-hidden rounded-2xl border bg-border md:grid-cols-2">
        {DESKTOP_DOWNLOADS.map((download) => (
          <li
            key={download.platform}
            className="flex flex-col gap-3 bg-background p-6 md:p-8"
          >
            <h3 className="flex items-center gap-3 font-heading text-lg font-semibold tracking-tight">
              <download.icon aria-hidden className="size-5 text-primary" />
              {t(`install.items.${download.platform}.title`)}
            </h3>
            <p className="max-w-xl text-base/relaxed text-pretty text-foreground/75">
              {t(`install.items.${download.platform}.body`)}
            </p>
          </li>
        ))}
      </ul>
    </MarketingSection>
  );
}
