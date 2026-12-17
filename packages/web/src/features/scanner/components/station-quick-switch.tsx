import { Button } from "@/components/ui/button";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useConnectedStations } from "@/features/scanner/api/use-connected-stations";
import { useStationName } from "@/features/scanner/api/use-station-name";
import { useStationStatus } from "@/features/scanner/api/use-station-status";
import { useStations } from "@/features/scanner/api/use-stations";
import { StationStatusDot } from "@/features/scanner/components/station-status-dot";
import type { StationQuickSwitchTabProps } from "@/lib/interfaces/stations";
import { useTranslation } from "react-i18next";

function StationQuickSwitchTab({ station, index, isActive }: StationQuickSwitchTabProps) {
  const { t } = useTranslation("scanner");
  const { setActiveStation } = useStations();
  const name = useStationName(station, index);
  const { status } = useStationStatus(station);
  return (
    <Button
      variant={isActive ? "selected" : "ghost"}
      aria-pressed={isActive}
      title={t("stations.quickSwitch.tabTitle", { name, number: index + 1 })}
      className="max-w-40 min-w-0 shrink gap-1.5 px-1.5"
      onClick={() => setActiveStation(station.id)}
    >
      <StationStatusDot status={status} />
      <span className="truncate">{name}</span>
      <span className="sr-only">{t(`stations.quickSwitch.status.${status}`)}</span>
    </Button>
  );
}

export function StationQuickSwitch() {
  const { t } = useTranslation("scanner");
  const canSwitchSorters = useFeatureFlag("sorterConnectFlow");
  const { activeStationId } = useStations();
  const connectedStations = useConnectedStations();
  if (!canSwitchSorters || connectedStations.length < 2) return null;
  return (
    <div role="group" aria-label={t("stations.quickSwitch.label")} className="flex min-w-0 shrink items-center gap-0.5">
      {connectedStations.map((station, index) => (
        <StationQuickSwitchTab
          key={station.id}
          station={station}
          index={index}
          isActive={station.id === activeStationId}
        />
      ))}
    </div>
  );
}
