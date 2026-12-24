import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useDesktopAppInfo } from "@/hooks/use-desktop-app-info";
import { copyWithToast } from "@/lib/clipboard";
import { useTranslation } from "react-i18next";

export function AppVersion() {
  const { t } = useTranslation("common");
  const isDesktopVersionEnabled = useFeatureFlag("desktopVersionInfo");
  const { isDesktopApp, isLoading, appInfo } = useDesktopAppInfo();

  if (!isDesktopApp || !isDesktopVersionEnabled || isLoading) {
    return <span className="text-foreground/70">v{__APP_VERSION__}</span>;
  }

  const webVersion = t("appVersionInfo.web", { version: __APP_VERSION__ });
  const desktopVersion = appInfo
    ? t("appVersionInfo.desktop", { version: appInfo.version })
    : t("appVersionInfo.desktopUnknown");
  const copiedDetails = [
    `Mault web: ${__APP_VERSION__} (${window.location.host})`,
    `Mault desktop: ${appInfo ? `${appInfo.version} (${appInfo.channel})` : "unknown"}`,
  ].join("\n");

  return (
    <Tooltip>
      <TooltipTrigger
        onClick={() =>
          void copyWithToast(
            copiedDetails,
            t("appVersionInfo.copied"),
            t("appVersionInfo.copyFailed"),
          )
        }
        className="cursor-pointer text-foreground/70 tabular-nums transition-colors hover:text-foreground"
      >
        {webVersion} · {desktopVersion}
        <span className="sr-only">. {t("appVersionInfo.copy")}</span>
      </TooltipTrigger>
      <TooltipContent side="top">
        {appInfo ? t("appVersionInfo.copy") : t("appVersionInfo.desktopUnknownHint")}
      </TooltipContent>
    </Tooltip>
  );
}
