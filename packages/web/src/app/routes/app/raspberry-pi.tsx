import { Callout } from "@/components/callout";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MachineBinGrid } from "@/features/machines/components/machine-bin-grid";
import { MachineCameraView } from "@/features/machines/components/machine-camera-view";
import { MachinePresetRow } from "@/features/machines/components/machine-preset-row";
import { MachineRecentCards } from "@/features/machines/components/machine-recent-cards";
import { useMachineLabels } from "@/features/machines/api/use-machine-labels";
import { useRaspberryPiHub } from "@/features/raspberry-pis/api/use-raspberry-pi-hub";
import { RaspberryPiRunDialog } from "@/features/raspberry-pis/components/raspberry-pi-run-dialog";
import { RaspberryPiRunSummary } from "@/features/raspberry-pis/components/raspberry-pi-run-summary";
import { RaspberryPiScanControls } from "@/features/raspberry-pis/components/raspberry-pi-scan-controls";
import { RaspberryPiUpdateStatus } from "@/features/raspberry-pis/components/raspberry-pi-update-status";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { formatShortDate } from "@/lib/format";
import { HOME_PATH, MOBILE_NAV_SCROLL_PADDING_CLASS, MOBILE_PAGE_BODY_CLASS } from "@/lib/constants/nav";
import { RASPBERRY_PI_HUB_PATH } from "@/lib/constants/raspberry-pis";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import { cn } from "@/lib/utils";
import { IconAlertTriangle, IconCamera } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useParams } from "react-router-dom";

export default function RaspberryPiPage() {
  const { t } = useTranslation("machines");
  const { t: tSettings } = useTranslation("settings");
  const { statusLabel } = useMachineLabels();
  const isMobile = useIsMobile();
  const { hostGuid } = useParams();
  const hub = useRaspberryPiHub();
  const [isStartingRun, setIsStartingRun] = useState(false);
  const entry = hub.entries.find((candidate) => candidate.host.guid === hostGuid) ?? null;

  if (!hub.isFlagLoading && !hub.isEnabled) return <Navigate to={HOME_PATH} replace />;
  if (!hub.isLoading && !hub.isError && !hub.isFlagLoading && !entry) return <Navigate to={RASPBERRY_PI_HUB_PATH} replace />;

  const title = entry?.host.name ?? t("hub.title");
  const machine = entry?.machine ?? null;

  const body = !entry ? (
    hub.isError ? (
      <LoadErrorCallout message={t("hub.loadFailed")} onRetry={() => void hub.refetch()} />
    ) : (
      <div className="flex flex-col gap-3 md:gap-2">
        <Skeleton className="aspect-[4/3] w-full rounded-card md:max-w-2xl" />
        <Skeleton className="h-16 rounded-card" />
      </div>
    )
  ) : (
    <div className="grid gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:gap-3">
      <div className="flex min-w-0 flex-col gap-4 md:gap-2">
        {machine ? (
          <MachineCameraView machine={machine} />
        ) : (
          <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-card bg-black px-6 text-center text-sm text-white/80">
            <IconCamera aria-hidden className="size-8" />
            <span>{entry.host.connected ? t("camera.idle") : t("hub.cameraOffline")}</span>
          </div>
        )}
        <section aria-labelledby="raspberry-pi-run-heading" className="flex flex-col gap-3 rounded-card bg-card p-3 md:gap-2">
          <h2 id="raspberry-pi-run-heading" className="text-sm font-semibold">
            {t("hub.runHeading")}
          </h2>
          <RaspberryPiRunSummary host={entry.host} machine={machine} />
          {machine?.attention && (
            <Callout variant="error" icon={IconAlertTriangle} title={statusLabel(machine)}>
              {machine.attention.detail}
            </Callout>
          )}
          <RaspberryPiScanControls host={entry.host} onStartRun={() => setIsStartingRun(true)} />
          <p className="text-xs text-foreground/70">{t("controls.remoteNote")}</p>
        </section>
        {machine && <MachineRecentCards machine={machine} />}
      </div>
      <div className="flex min-w-0 flex-col gap-4 md:gap-2">
        {machine ? (
          <>
            <MachinePresetRow machine={machine} />
            <MachineBinGrid machine={machine} />
          </>
        ) : (
          <Callout variant="neutral">{t("bins.unavailable")}</Callout>
        )}
        <section aria-labelledby="raspberry-pi-device-heading" className="flex flex-col gap-2 rounded-card bg-card p-3">
          <h2 id="raspberry-pi-device-heading" className="text-sm font-semibold">
            {t("hub.deviceHeading")}
          </h2>
          <p className="text-xs text-foreground/70">
            {[
              tSettings("raspberryPis.linkedOn", { date: formatShortDate(entry.host.pairedAt) }),
              entry.host.lastSeenAt
                ? tSettings("raspberryPis.lastSeen", { date: formatShortDate(entry.host.lastSeenAt) })
                : null,
              entry.host.update?.installedVersion
                ? tSettings("raspberryPis.version", { version: entry.host.update.installedVersion })
                : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <RaspberryPiUpdateStatus host={entry.host} canManage={hub.canManage} />
          <div>
            <Button variant="outline" nativeButton={false} render={<Link to={SETTINGS_PATHS["raspberry-pis"]} />}>
              {t("hub.manage")}
            </Button>
          </div>
        </section>
      </div>
    </div>
  );

  const runDialog = entry && (
    <RaspberryPiRunDialog host={entry.host} open={isStartingRun} onOpenChange={setIsStartingRun} />
  );

  if (isMobile) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <MobilePageHeader title={title} backTo={RASPBERRY_PI_HUB_PATH} />
        <div className={cn("min-h-0 flex-1 overflow-y-auto", MOBILE_NAV_SCROLL_PADDING_CLASS)}>
          <div className={MOBILE_PAGE_BODY_CLASS}>{body}</div>
        </div>
        {runDialog}
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader title={title} backTo={RASPBERRY_PI_HUB_PATH} backLabel={t("hub.title")} />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-6xl flex-col p-4 md:px-3 md:py-2">{body}</div>
      </div>
      {runDialog}
    </div>
  );
}
