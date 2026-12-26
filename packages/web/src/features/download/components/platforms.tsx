import { MarketingSection } from "@/components/marketing-section";
import { buttonVariants } from "@/components/ui/button";
import { detectDesktopPlatform } from "@/features/download/lib/detect-platform";
import { useClientValue } from "@/hooks/use-client-value";
import {
  DESKTOP_DOWNLOADS,
  DESKTOP_RELEASE_URL,
} from "@/lib/constants/download";
import { cn } from "@/lib/utils";
import { IconDownload, IconExternalLink } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function DownloadPlatforms() {
  const { t } = useTranslation("download");
  const detected = useClientValue(detectDesktopPlatform, null);

  return (
    <MarketingSection
      id="platforms"
      heading={t("platforms.title")}
      subtitle={t("platforms.description")}
    >
      <div className="grid rounded-2xl border max-sm:divide-y sm:grid-cols-2 sm:divide-x">
        {DESKTOP_DOWNLOADS.map((download) => {
          const isDetected = download.platform === detected;
          return (
            <div
              key={download.platform}
              className="flex flex-col items-start gap-6 p-6 md:p-8"
            >
              <div className="flex w-full items-center justify-between gap-2">
                <download.icon aria-hidden className="size-7" />
                {isDetected && (
                  <span className="text-sm font-medium text-foreground/70">
                    {t("platforms.yourSystem")}
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col gap-1">
                <h3 className="mb-1 font-heading text-2xl font-semibold tracking-tight">
                  {t(`platforms.items.${download.platform}.name`)}
                </h3>
                <p className="text-base/relaxed text-foreground/75">
                  {t(`platforms.items.${download.platform}.requirements`)}
                </p>
                <p className="text-base/relaxed text-foreground/75">
                  {t(`platforms.items.${download.platform}.file`)}
                </p>
              </div>
              <a
                href={download.href}
                className={cn(
                  buttonVariants({
                    variant: isDetected ? "default" : "secondary",
                    size: "marketing-lg",
                  }),
                )}
              >
                <IconDownload aria-hidden />
                {t("platforms.download")}
              </a>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm text-foreground/70">
        <p>{t("platforms.macosSoon")}</p>
        <a
          href={DESKTOP_RELEASE_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 hover:text-foreground"
        >
          <IconExternalLink className="size-4" />
          {t("platforms.allReleases")}
        </a>
      </div>
    </MarketingSection>
  );
}
