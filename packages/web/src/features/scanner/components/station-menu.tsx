import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useNextSorterNeedingAttention } from "@/features/scanner/api/use-next-sorter-needing-attention";
import { useStationAttentionLabel } from "@/features/scanner/api/use-station-attention-label";
import { useStationName } from "@/features/scanner/api/use-station-name";
import { useStationStatus } from "@/features/scanner/api/use-station-status";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { HotkeyHint } from "@/components/hotkey-hint";
import { SORTER_SWITCH_HOTKEY_IDS } from "@/lib/constants/hotkeys";
import { useStations } from "@/features/scanner/api/use-stations";
import { useConnectedStations } from "@/features/scanner/api/use-connected-stations";
import { useDeviceAutoConnect } from "@/features/scanner/api/use-device-auto-connect";
import { usePiHostState } from "@/hooks/use-pi-host";
import {
  piScanHoldsPort,
  stopPiScanSession,
} from "@/features/scanner/api/pi-scan-session";
import { settlePiScanSessionRequest } from "@/features/scanner/lib/pi-scan-session-result";
import { useHostStationSession } from "@/features/scanner/api/use-host-station-session";
import { ConnectSorterMenuOptions } from "@/features/scanner/components/connect-sorter-menu-options";
import { StationStatusDot } from "@/features/scanner/components/station-status-dot";
import { SORTERS_OVERVIEW_PATH } from "@/lib/constants/scanner";
import type {
  StationIdentityProps,
  StationMenuItemProps,
} from "@/lib/interfaces/stations";
import { cn } from "@/lib/utils";
import {
  IconAlertTriangle,
  IconAlertTriangleFilled,
  IconCheck,
  IconCpu,
  IconLayoutGrid,
  IconPlugConnectedX,
  IconPlayerStop,
  IconSelector,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

function StationMenuItem({ station, index, isActive }: StationMenuItemProps) {
  const { t } = useTranslation("scanner");
  const { setActiveStation } = useStations();
  const name = useStationName(station, index);
  const attentionLabel = useStationAttentionLabel();
  const { status, attention } = useStationStatus(station);
  const canSwitchSorters = useFeatureFlag("sorterConnectFlow");
  return (
    <DropdownMenuItem onClick={() => setActiveStation(station.id)}>
      <StationStatusDot status={status} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate">{name}</span>
        {!attention && (
          <span className="sr-only">
            {status === "sorting"
              ? t("scannerPip.sorting")
              : t("scannerPip.paused")}
          </span>
        )}
        {attention && (
          <span className="truncate text-2xs text-destructive">
            {attentionLabel(attention)}
          </span>
        )}
      </span>
      {canSwitchSorters && index < SORTER_SWITCH_HOTKEY_IDS.length && (
        <HotkeyHint id={SORTER_SWITCH_HOTKEY_IDS[index]} />
      )}
      <IconCheck
        className={isActive ? "shrink-0 text-primary" : "invisible shrink-0"}
      />
    </DropdownMenuItem>
  );
}

function ActiveStationName({ station, index }: StationIdentityProps) {
  return <>{useStationName(station, index)}</>;
}

function DisconnectActiveStationItem({
  station,
  index,
}: StationIdentityProps) {
  const { t } = useTranslation("scanner");
  const { disconnectStation } = useStations();
  const hostState = useHostStationSession(station.id);
  const hostOwnsStation = hostState !== null && piScanHoldsPort(hostState);
  const name = useStationName(station, index);
  if (hostOwnsStation) {
    return (
      <DropdownMenuItem
        variant="destructive"
        disabled={hostState.stopping}
        onClick={() =>
          void settlePiScanSessionRequest(
            stopPiScanSession(),
            t("piScan.requestFailed"),
          )
        }
      >
        <IconPlayerStop />
        {t("piScan.stop")}
      </DropdownMenuItem>
    );
  }
  return (
    <DropdownMenuItem
      variant="destructive"
      onClick={() => disconnectStation(station.id)}
    >
      <IconPlugConnectedX />
      {t("stations.disconnect", { name })}
    </DropdownMenuItem>
  );
}

function AutoConnectActiveStationItem({ station, index }: StationIdentityProps) {
  const { t } = useTranslation("scanner");
  const name = useStationName(station, index);
  const { device, autoConnect, isSaving, setAutoConnect } = useDeviceAutoConnect(
    station.deviceGuid ?? null,
  );
  if (!device) return null;
  return (
    <DropdownMenuCheckboxItem
      checked={autoConnect}
      disabled={isSaving}
      closeOnClick={false}
      onCheckedChange={(checked) => setAutoConnect(checked)}
    >
      {t("stations.autoConnect.label", { name })}
    </DropdownMenuCheckboxItem>
  );
}

export function StationMenu() {
  const { t } = useTranslation("scanner");
  const navigate = useNavigate();
  const { activeStationId, stationIdsNeedingAttention } = useStations();
  const { goToNextSorterNeedingAttention } = useNextSorterNeedingAttention();
  const connectedStations = useConnectedStations();
  const isConnectFlowEnabled = useFeatureFlag("sorterConnectFlow");
  const { piHost } = usePiHostState();
  const showsQuickSwitch = isConnectFlowEnabled && connectedStations.length > 1;
  const activeIndex = connectedStations.findIndex(
    (station) => station.id === activeStationId,
  );
  const activeStation =
    activeIndex >= 0 ? connectedStations[activeIndex] : undefined;
  const hasConnectedStations = connectedStations.length > 0;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            data-tour="station-menu"
            className="max-w-56 min-w-0 shrink gap-1.5 px-1 hover:bg-sidebar-accent aria-expanded:bg-sidebar-accent"
          >
            <span className="relative grid size-4.5 shrink-0 place-items-center rounded-sm bg-foreground text-background">
              <IconCpu className="size-3" />
              {hasConnectedStations &&
                (stationIdsNeedingAttention.length > 0 ? (
                  <span className="absolute -right-1 -bottom-1 grid place-items-center rounded-full bg-sidebar">
                    <IconAlertTriangleFilled className="size-3 text-destructive" />
                  </span>
                ) : (
                  <span className="absolute -right-0.5 -bottom-0.5 size-2 rounded-full bg-success-foreground ring-2 ring-sidebar" />
                ))}
            </span>
            {stationIdsNeedingAttention.length > 0 && (
              <span className="sr-only">
                {t("stations.attention.count", {
                  count: stationIdsNeedingAttention.length,
                })}
              </span>
            )}
            <span
              className={cn(
                "truncate font-semibold",
                hasConnectedStations ? "text-foreground" : "text-foreground/70",
                showsQuickSwitch && "sr-only",
              )}
            >
              {showsQuickSwitch ? (
                t("stations.tabsLabel")
              ) : activeStation ? (
                <ActiveStationName
                  station={activeStation}
                  index={activeIndex}
                />
              ) : hasConnectedStations ? (
                t("stations.overview.open")
              ) : (
                t("stations.noneConnected")
              )}
            </span>
            <IconSelector className="size-3.5 text-foreground/70" />
          </Button>
        }
      />
      <DropdownMenuContent
        side="bottom"
        align="start"
        sideOffset={8}
        className="w-64"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("stations.tabsLabel")}</DropdownMenuLabel>
          {!hasConnectedStations && (
            <p className="px-2 py-1.5 text-xs text-foreground/70">
              {t("stations.noneConnected")}
            </p>
          )}
          {connectedStations.map((station, index) => (
            <StationMenuItem
              key={station.id}
              station={station}
              index={index}
              isActive={station.id === activeStationId}
            />
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {goToNextSorterNeedingAttention && (
          <DropdownMenuItem onClick={goToNextSorterNeedingAttention}>
            <IconAlertTriangle />
            {t("stations.attention.goToNext")}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => navigate(SORTERS_OVERVIEW_PATH)}>
          <IconLayoutGrid />
          {t("stations.overview.open")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <ConnectSorterMenuOptions />
        {activeStation && (
          <>
            <DropdownMenuSeparator />
            {isConnectFlowEnabled && !piHost && (
              <AutoConnectActiveStationItem
                station={activeStation}
                index={activeIndex}
              />
            )}
            <DisconnectActiveStationItem
              station={activeStation}
              index={activeIndex}
            />
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
