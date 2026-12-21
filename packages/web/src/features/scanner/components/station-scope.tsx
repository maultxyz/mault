import { BinConfigsProvider } from "@/features/bins/api/use-bin-configs";
import { BinHeightsProvider } from "@/features/calibration/api/use-bin-heights";
import { BinRoutesProvider } from "@/features/calibration/api/use-bin-routes";
import { DeviceCalibrationSyncProvider } from "@/features/calibration/api/use-device-calibration-sync";
import { FeederConfigProvider } from "@/features/calibration/api/use-feeder-config";
import { ModuleConfigsProvider } from "@/features/calibration/api/use-module-configs";
import { ModuleCountConfigProvider } from "@/features/calibration/api/use-module-count-config";
import { OfflineCalibrationProvider } from "@/features/calibration/api/use-offline-calibration";
import { SetupWizardProvider } from "@/features/calibration/api/use-setup-wizard";
import { DeviceSetupWizard } from "@/features/calibration/components/device-setup-wizard";
import { CardFiltersProvider } from "@/features/cards/api/use-card-filters";
import { CollectionsProvider } from "@/features/collections/api/use-collections";
import { CameraProvider } from "@/features/scanner/api/use-camera";
import { ScannedCardsProvider } from "@/features/scanner/api/use-scanned-cards";
import { ScanRemovalProvider } from "@/features/scanner/api/use-scan-removal";
import { SerialProvider } from "@/features/scanner/api/use-serial";
import {
  StationContext,
  useStations,
} from "@/features/scanner/api/use-stations";
import { StationOverviewTile } from "@/features/scanner/components/station-overview-tile";
import { StationPanel } from "@/features/scanner/components/station-panel";
import { StationSummaryReporter } from "@/features/scanner/components/station-summary-reporter";
import { MachineStatusPublisher } from "@/features/machines/components/machine-status-publisher";
import { SorterLedControlProvider } from "@/features/scanner/api/use-sorter-led-control";
import { SorterDisplaySync } from "@/features/scanner/components/sorter-display-sync";
import { usePiHost } from "@/hooks/use-pi-host";
import type { StationState } from "@/lib/interfaces/stations";
import { useMemo } from "react";
import { createPortal } from "react-dom";

export function StationScope({
  station,
  index,
  children,
}: {
  station: StationState;
  index: number;
  children: React.ReactNode;
}) {
  const {
    activeStationId,
    connectedStationIds,
    panelLayout,
    panelsDocked,
    getPanelElement,
    isStationLive,
    overviewOpen,
    getOverviewTileElement,
  } = useStations();
  const piHost = usePiHost();
  const isActive = station.id === activeStationId;
  const isLive = isStationLive(station.id);
  const showsPanel = panelsDocked
    ? isLive
    : connectedStationIds.has(station.id);
  const showsOverviewTile = overviewOpen && connectedStationIds.has(station.id);
  const value = useMemo(
    () => ({ station, index, isActive, isLive }),
    [station, index, isActive, isLive],
  );

  return (
    <StationContext value={value}>
      <CollectionsProvider>
        <CameraProvider>
          <SerialProvider>
            <BinRoutesProvider>
              <BinHeightsProvider>
                <ModuleCountConfigProvider>
                  <BinConfigsProvider>
                    <DeviceCalibrationSyncProvider>
                      <ModuleConfigsProvider>
                        <FeederConfigProvider>
                          <ScannedCardsProvider>
                            <CardFiltersProvider>
                              <ScanRemovalProvider>
                                <OfflineCalibrationProvider>
                                  <SetupWizardProvider>
                                    <SorterLedControlProvider
                                      syncsLeds={
                                        connectedStationIds.has(station.id) &&
                                        !(piHost && index === 0)
                                      }
                                    >
                                      {isActive && children}
                                      {isActive && <DeviceSetupWizard />}
                                      {connectedStationIds.has(station.id) && (
                                        <StationSummaryReporter />
                                      )}
                                      {connectedStationIds.has(station.id) &&
                                        !(piHost && index === 0) && (
                                          <MachineStatusPublisher />
                                        )}
                                      {connectedStationIds.has(station.id) &&
                                        !(piHost && index === 0) && (
                                          <SorterDisplaySync />
                                        )}
                                      {panelLayout &&
                                        showsPanel &&
                                        createPortal(
                                          <StationPanel layout={panelLayout} />,
                                          getPanelElement(station.id),
                                        )}
                                      {showsOverviewTile &&
                                        createPortal(
                                          <StationOverviewTile />,
                                          getOverviewTileElement(station.id),
                                        )}
                                    </SorterLedControlProvider>
                                  </SetupWizardProvider>
                                </OfflineCalibrationProvider>
                              </ScanRemovalProvider>
                            </CardFiltersProvider>
                          </ScannedCardsProvider>
                        </FeederConfigProvider>
                      </ModuleConfigsProvider>
                    </DeviceCalibrationSyncProvider>
                  </BinConfigsProvider>
                </ModuleCountConfigProvider>
              </BinHeightsProvider>
            </BinRoutesProvider>
          </SerialProvider>
        </CameraProvider>
      </CollectionsProvider>
    </StationContext>
  );
}
