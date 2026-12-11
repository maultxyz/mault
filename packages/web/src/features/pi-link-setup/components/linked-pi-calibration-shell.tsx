import { BaseProviders } from "@/app/providers";
import { BrandMark } from "@/components/brand-mark";
import { Callout } from "@/components/callout";
import { RouteAnnouncer } from "@/components/route-announcer";
import { SkipLink } from "@/components/skip-link";
import { Button } from "@/components/ui/button";
import { BinHeightsProvider } from "@/features/calibration/api/use-bin-heights";
import { BinRoutesProvider } from "@/features/calibration/api/use-bin-routes";
import { DeviceCalibrationSyncProvider } from "@/features/calibration/api/use-device-calibration-sync";
import { FeederConfigProvider } from "@/features/calibration/api/use-feeder-config";
import { ModuleConfigsProvider } from "@/features/calibration/api/use-module-configs";
import { ModuleCountConfigProvider } from "@/features/calibration/api/use-module-count-config";
import { OfflineCalibrationProvider } from "@/features/calibration/api/use-offline-calibration";
import { SetupWizardProvider } from "@/features/calibration/api/use-setup-wizard";
import { CameraProvider } from "@/features/scanner/api/use-camera";
import { SerialProvider } from "@/features/scanner/api/use-serial";
import {
  StationContext,
  StationsProvider,
  useStations,
} from "@/features/scanner/api/use-stations";
import { useLinkedPiLocalSession } from "@/hooks/use-linked-pi-local-session";
import { MAIN_CONTENT_ID } from "@/lib/constants/a11y";
import { MARKETING_PAGE_PATHS } from "@/lib/constants/marketing-pages";
import type { LinkedPiStationScopeProps } from "@/lib/interfaces/raspberry-pis";
import { IconArrowLeft, IconInfoCircle } from "@tabler/icons-react";
import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link, Outlet } from "react-router-dom";

function LinkedPiStationScope({ deviceGuid, children }: LinkedPiStationScopeProps) {
  const { stations, activeStationId, isStationLive, bindStationDevice } = useStations();
  const station = stations.find((candidate) => candidate.id === activeStationId) ?? stations[0];
  const isLive = isStationLive(station.id);
  const value = useMemo(
    () => ({ station, index: 0, isActive: true, isLive }),
    [station, isLive],
  );

  useEffect(() => {
    if (deviceGuid && !station.deviceGuid) bindStationDevice(station.id, deviceGuid);
  }, [deviceGuid, station.id, station.deviceGuid, bindStationDevice]);

  return (
    <StationContext value={value}>
      <CameraProvider>
        <SerialProvider>
          <BinRoutesProvider>
            <BinHeightsProvider>
              <ModuleCountConfigProvider>
                <DeviceCalibrationSyncProvider>
                  <ModuleConfigsProvider>
                    <FeederConfigProvider>
                      <OfflineCalibrationProvider>
                        <SetupWizardProvider>{children}</SetupWizardProvider>
                      </OfflineCalibrationProvider>
                    </FeederConfigProvider>
                  </ModuleConfigsProvider>
                </DeviceCalibrationSyncProvider>
              </ModuleCountConfigProvider>
            </BinHeightsProvider>
          </BinRoutesProvider>
        </SerialProvider>
      </CameraProvider>
    </StationContext>
  );
}

export function LinkedPiCalibrationShell() {
  const { t } = useTranslation("common");
  const session = useLinkedPiLocalSession();
  const hostName = session?.hostName ?? "";
  const orgName = session?.orgName ?? "";
  const hostLabel = t("linkedPiCalibration.hostLabel", { name: hostName });

  useEffect(() => {
    document.title = `${hostLabel} · Mault`;
  }, [hostLabel]);

  return (
    <BaseProviders>
      <StationsProvider>
        <LinkedPiStationScope deviceGuid={session?.deviceGuid ?? null}>
          <SkipLink />
          <RouteAnnouncer />
          <div className="flex h-dvh flex-col bg-background pt-[env(safe-area-inset-top)]">
            <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-2 md:px-3">
              <BrandMark size="sm" />
              <div className="flex min-w-0 flex-1 flex-col">
                <p className="truncate text-sm font-semibold">{hostLabel}</p>
                <p className="truncate text-xs text-foreground/70">
                  {t("linkedPiCalibration.orgLabel", { name: orgName })}
                </p>
              </div>
              <Button
                variant="ghost"
                nativeButton={false}
                render={<Link to={MARKETING_PAGE_PATHS.home} />}
              >
                <IconArrowLeft />
                {t("linkedPiCalibration.backToSetup")}
              </Button>
            </header>
            <main
              id={MAIN_CONTENT_ID}
              tabIndex={-1}
              className="flex min-h-0 flex-1 flex-col gap-2 pt-2 outline-none"
            >
              <Callout icon={IconInfoCircle} className="mx-4 md:mx-3">
                {t("linkedPiCalibration.savesTo", { org: orgName })}
              </Callout>
              <Outlet />
            </main>
          </div>
        </LinkedPiStationScope>
      </StationsProvider>
    </BaseProviders>
  );
}
