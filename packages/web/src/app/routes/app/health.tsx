import { Callout } from "@/components/callout";
import {
  SettingsSection,
  SettingsSections,
} from "@/components/settings-section";
import {
  MOBILE_ACCOUNT_PATH,
  MOBILE_ICON_BUTTON_CLASS,
  MOBILE_NAV_SCROLL_PADDING_CLASS,
} from "@/lib/constants/nav";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GameCoverageList } from "@/features/games/components/game-coverage-list";
import { useHealthQuery } from "@/features/health/api/health";
import { CardLookup } from "@/features/health/components/card-lookup";
import { OcrRegionGallery } from "@/features/health/components/ocr-region-gallery";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { PageHeader } from "@/components/page-header";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { useSyncState } from "@/lib/app-stream";
import {
  IconAlertTriangle,
  IconCircleCheck,
  IconRefresh,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { appLocale } from "@/lib/format";

export default function HealthPage() {
  const { t } = useTranslation("health");
  const { t: tGames } = useTranslation("games");
  const { data, isFetching, isLoading, refetch } = useHealthQuery();
  const isSyncing = useSyncState().status === "running";
  const isMobile = useIsMobile();

  const refreshButton = isMobile ? (
    <Button
      size="icon"
      variant="ghost"
      className={MOBILE_ICON_BUTTON_CLASS}
      aria-label={t("refresh")}
      onClick={() => refetch()}
      disabled={isFetching || isSyncing}
    >
      <IconRefresh className={isFetching ? "animate-spin" : undefined} />
    </Button>
  ) : (
    <Button
      variant="outline"
      onClick={() => refetch()}
      disabled={isFetching || isSyncing}
    >
      <IconRefresh className={`size-3.5 ${isFetching ? "animate-spin" : ""}`} />
      {t("refresh")}
    </Button>
  );
  const syncNote = isSyncing && (
    <p className="text-xs text-foreground/70">{t("pausedDuringSync")}</p>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {isMobile && (
        <MobilePageHeader
          title={t("title")}
          subtitle={t("subtitle")}
          backTo={MOBILE_ACCOUNT_PATH}
          actions={refreshButton}
        />
      )}
      <div
        className={cn(
          "min-h-0 flex-1 overflow-y-auto w-full",
          MOBILE_NAV_SCROLL_PADDING_CLASS,
        )}
      >
        {!isMobile && (
          <PageHeader
            title={t("title")}
            description={t("subtitle")}
            actions={
              <>
                {syncNote}
                {refreshButton}
              </>
            }
            maxWidthClassName="max-w-2xl"
          />
        )}
        <div className="flex flex-col p-4 md:px-3 md:py-2 max-w-2xl mx-auto w-full gap-5 md:gap-2">
          {isMobile && syncNote}

          {data && (
            <Callout
              variant={data.healthy ? "success" : "error"}
              icon={data.healthy ? IconCircleCheck : IconAlertTriangle}
              title={data.healthy ? t("allHealthy") : t("someUnhealthy")}
            >
              {t("lastChecked", {
                time: new Date(data.checkedAt).toLocaleTimeString(appLocale()),
              })}
            </Callout>
          )}

          <div className="divide-y divide-border overflow-hidden rounded-card bg-card">
            {isLoading && (
              <div className="p-4 text-sm text-foreground/70">
                {t("loading")}
              </div>
            )}
            {data?.checks.map((check) => (
              <div
                key={check.name}
                className="flex items-center justify-between gap-3 p-3"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`size-2 rounded-full shrink-0 ${
                      check.status === "ok" ? "bg-success" : "bg-destructive"
                    }`}
                  />
                  <span className="text-sm truncate">{check.name}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {check.status === "error" && check.message && (
                    <span role="alert" className="text-sm text-destructive">
                      {check.message}
                    </span>
                  )}
                  <span className="text-xs text-foreground/70 tabular-nums">
                    {t("latency", { ms: check.latencyMs })}
                  </span>
                  <Badge
                    variant={check.status === "ok" ? "success" : "destructive"}
                  >
                    {check.status === "ok" ? t("statusOk") : t("statusError")}
                  </Badge>
                </div>
              </div>
            ))}
          </div>

          <SettingsSections>
            <SettingsSection
              heading={tGames("gameCoverage.heading")}
              description={tGames("gameCoverage.description")}
            >
              <GameCoverageList />
            </SettingsSection>
            <SettingsSection
              heading={t("cardLookup.heading")}
              description={t("cardLookup.description")}
            >
              <CardLookup />
            </SettingsSection>
            <SettingsSection
              heading={t("ocrRegions.heading")}
              description={t("ocrRegions.description")}
            >
              <OcrRegionGallery />
            </SettingsSection>
          </SettingsSections>
        </div>
      </div>
    </div>
  );
}
