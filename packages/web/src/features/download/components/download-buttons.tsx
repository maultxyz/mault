import { buttonVariants } from "@/components/ui/button";
import { detectDesktopPlatform } from "@/features/download/lib/detect-platform";
import { useClientValue } from "@/hooks/use-client-value";
import { DESKTOP_DOWNLOADS } from "@/lib/constants/download";
import { cn } from "@/lib/utils";
import { IconDownload } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function DownloadButtons() {
  const { t } = useTranslation("download");
  const platform = useClientValue(detectDesktopPlatform, null);
  const download = DESKTOP_DOWNLOADS.find((item) => item.platform === platform);

  if (!download) {
    return (
      <a
        href="#platforms"
        className={cn(buttonVariants({ variant: "default", size: "marketing-lg" }))}
      >
        <IconDownload aria-hidden />
        {t("hero.choosePlatform")}
      </a>
    );
  }
  return (
    <>
      <a
        href={download.href}
        className={cn(buttonVariants({ variant: "default", size: "marketing-lg" }))}
      >
        <download.icon aria-hidden />
        {t("hero.downloadFor", { platform: t(`platforms.items.${download.platform}.name`) })}
      </a>
      <a
        href="#platforms"
        className={cn(buttonVariants({ variant: "secondary", size: "marketing-lg" }))}
      >
        {t("hero.otherPlatforms")}
      </a>
    </>
  );
}
