import { Callout } from "@/components/callout";
import { useMachineLabels } from "@/features/machines/api/use-machine-labels";
import { useSorterAttentionHelp } from "@/features/scanner/api/use-sorters-page";
import { MachineBinGrid } from "@/features/machines/components/machine-bin-grid";
import { MachineCameraView } from "@/features/machines/components/machine-camera-view";
import { MachinePresetRow } from "@/features/machines/components/machine-preset-row";
import { MachineRecentCards } from "@/features/machines/components/machine-recent-cards";
import { RaspberryPiRunDialog } from "@/features/raspberry-pis/components/raspberry-pi-run-dialog";
import { RaspberryPiRunSummary } from "@/features/raspberry-pis/components/raspberry-pi-run-summary";
import { RaspberryPiScanControls } from "@/features/raspberry-pis/components/raspberry-pi-scan-controls";
import type { RaspberryPiHubEntry } from "@/lib/interfaces/raspberry-pis";
import { IconAlertTriangle, IconCamera } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function LinkedPiMachinePanel({ host, machine }: RaspberryPiHubEntry) {
  const { t } = useTranslation("machines");
  const { statusLabel } = useMachineLabels();
  const attentionHelp = useSorterAttentionHelp();
  const [isStartingRun, setIsStartingRun] = useState(false);

  return (
    <article aria-label={host.name} className="flex min-w-0 flex-col gap-4 md:gap-2">
      {machine ? (
        <MachineCameraView machine={machine} />
      ) : (
        <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-card bg-black px-6 text-center text-sm text-white/80">
          <IconCamera aria-hidden className="size-8" />
          <span>{host.connected ? t("camera.idle") : t("hub.cameraOffline")}</span>
        </div>
      )}
      <RaspberryPiRunSummary host={host} machine={machine} />
      {machine?.attention && (
        <Callout variant="error" icon={IconAlertTriangle} title={statusLabel(machine)}>
          {machine.attention.detail}
          {attentionHelp(machine.attention.kind) && <p>{attentionHelp(machine.attention.kind)}</p>}
        </Callout>
      )}
      <RaspberryPiScanControls host={host} onStartRun={() => setIsStartingRun(true)} />
      <p className="text-xs text-foreground/70">{t("controls.remoteNote")}</p>
      {machine ? (
        <>
          <MachinePresetRow machine={machine} />
          <MachineRecentCards machine={machine} />
          <MachineBinGrid machine={machine} />
        </>
      ) : (
        <Callout variant="neutral">{t("bins.unavailable")}</Callout>
      )}
      <RaspberryPiRunDialog host={host} open={isStartingRun} onOpenChange={setIsStartingRun} />
    </article>
  );
}
