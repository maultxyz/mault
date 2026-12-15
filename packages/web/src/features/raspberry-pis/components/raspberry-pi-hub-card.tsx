import { Button } from "@/components/ui/button";
import {
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useCollections } from "@/features/collections/api/use-collections";
import { useMachineCameraFrame } from "@/features/machines/api/use-machine-camera-frame";
import { useMachineLabels } from "@/features/machines/api/use-machine-labels";
import { useRaspberryPiScan } from "@/features/raspberry-pis/api/use-raspberry-pis";
import { RaspberryPiRunDialog } from "@/features/raspberry-pis/components/raspberry-pi-run-dialog";
import { useCollectionCardCount } from "@/features/scanner/api/use-collection-card-count";
import { useSorterAttentionHelp } from "@/features/scanner/api/use-sorters-page";
import { StationOverviewCard } from "@/features/scanner/components/station-overview-card";
import { useNow } from "@/hooks/use-now";
import {
  RASPBERRY_PI_HUB_TILE_STATUS,
  RASPBERRY_PI_RATE_REFRESH_MS,
} from "@/lib/constants/raspberry-pis";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import type { LinkedPiTileCameraProps, RaspberryPiHubCardProps } from "@/lib/interfaces/raspberry-pis";
import {
  machineShowsLiveCamera,
  piHostScanControls,
  piScanCardsPerMinute,
  raspberryPiHubStatus,
} from "@magic-vault/shared";
import {
  IconArrowRight,
  IconCamera,
  IconHandStop,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlayerStop,
  IconSettings,
} from "@tabler/icons-react";
import { useState } from "react";
import { SecondAttemptActions } from "@/features/scanner/components/second-attempt-actions";
import { secondAttemptHoldText } from "@/features/scanner/lib/second-attempt";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

function LinkedPiTileCamera({ machine }: LinkedPiTileCameraProps) {
  const { t } = useTranslation("machines");
  const { imageUrl } = useMachineCameraFrame(machine);
  return imageUrl ? (
    <img
      src={imageUrl}
      alt={t("camera.label", { name: machine.name })}
      className="absolute inset-0 size-full object-contain"
    />
  ) : (
    <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-white/70">
      <IconCamera aria-hidden className="size-5" />
      <span className="text-2xs">{t("camera.loading")}</span>
    </div>
  );
}

export function RaspberryPiHubCard({ entry }: RaspberryPiHubCardProps) {
  const { t } = useTranslation("machines");
  const { t: tSettings } = useTranslation("settings");
  const { t: tScanner } = useTranslation("scanner");
  const navigate = useNavigate();
  const { statusLabel } = useMachineLabels();
  const attentionHelp = useSorterAttentionHelp();
  const { collections } = useCollections();
  const now = useNow(RASPBERRY_PI_RATE_REFRESH_MS);
  const [isStartingRun, setIsStartingRun] = useState(false);
  const { host, machine } = entry;
  const scan = useRaspberryPiScan(host.guid);
  const controls = piHostScanControls(host);
  const scanState = host.scanState;
  const hubStatus = raspberryPiHubStatus(host, machine);
  const isRunning = hubStatus === "sorting" || hubStatus === "paused" || hubStatus === "attention" || hubStatus === "stopping";
  const canStartRun = host.connected && (controls.statusKey === "idle" || controls.statusKey === "error");
  const collectionGuid = isRunning ? scanState?.collectionGuid : undefined;
  const collectionName =
    machine?.collectionName ?? collections.find((collection) => collection.guid === collectionGuid)?.name;
  const totalCount = useCollectionCardCount(collectionGuid ?? undefined);
  const isBusy = scan.isPending;
  const attentionLabel = controls.secondAttemptHold
    ? secondAttemptHoldText(tScanner, controls.secondAttemptHold)
    : machine?.attention
    ? statusLabel(machine)
    : scanState?.phase === "error"
      ? (scanState.message ?? tScanner("stations.attention.needsAttention"))
      : undefined;
  const helpText = !attentionLabel || controls.secondAttemptHold
    ? null
    : scanState?.phase === "error"
      ? tScanner("stations.attention.howToFix.piStopped")
      : attentionHelp(machine?.attention?.kind);
  const actionsDisabled = isBusy || !host.connected;

  return (
    <>
      <StationOverviewCard
        name={host.name}
        status={RASPBERRY_PI_HUB_TILE_STATUS[hubStatus]}
        statusLabel={t(`hub.status.${hubStatus}`)}
        collectionName={collectionName}
        totalCount={totalCount}
        sessionScanCount={isRunning ? (scanState?.cardsScanned ?? 0) : 0}
        attentionLabel={attentionLabel}
        attentionHelp={helpText}
        showsRunDetails
        presetName={machine?.presetName}
        binFill={machine?.binFill}
        cardsPerMinute={isRunning && scanState ? piScanCardsPerMinute(scanState, now) : null}
        camera={
          machine && machineShowsLiveCamera(machine) ? (
            <LinkedPiTileCamera machine={machine} />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 px-4 text-center text-white/70">
              <IconCamera aria-hidden className="size-5" />
              <span className="text-2xs">{t("camera.idle")}</span>
            </div>
          )
        }
        action={
          <>
            {canStartRun && (
              <Button variant="outline" disabled={actionsDisabled} onClick={() => setIsStartingRun(true)}>
                <IconPlayerPlay />
                {tSettings("raspberryPis.startRun")}
              </Button>
            )}
            {controls.secondAttemptHold ? (
              <SecondAttemptActions
                disabled={actionsDisabled}
                onTryAgain={() =>
                  scan.mutate({ kind: "action", action: "resume", body: { secondAttempt: "tryAgain" } })
                }
                onSortAnyway={() =>
                  scan.mutate({ kind: "action", action: "resume", body: { secondAttempt: "sortAnyway" } })
                }
              />
            ) : (
              controls.canResume && (
                <Button
                  variant="outline"
                  disabled={actionsDisabled}
                  onClick={() => scan.mutate({ kind: "action", action: "resume" })}
                >
                  <IconPlayerPlay />
                  {tSettings("raspberryPis.resume")}
                </Button>
              )
            )}
            {controls.canPause && (
              <Button
                size="icon"
                variant="outline"
                aria-label={tSettings("raspberryPis.pause")}
                title={tSettings("raspberryPis.pause")}
                disabled={actionsDisabled}
                onClick={() => scan.mutate({ kind: "action", action: "pause" })}
              >
                <IconPlayerPause />
              </Button>
            )}
            {controls.canEmergencyStop && (
              <Button
                size="icon"
                variant="destructive"
                aria-label={tSettings("raspberryPis.emergencyStop")}
                title={tSettings("raspberryPis.emergencyStop")}
                onClick={() => scan.mutate({ kind: "action", action: "emergency-stop" })}
              >
                <IconHandStop />
              </Button>
            )}
          </>
        }
        menu={
          <>
            {controls.canPause && scanState && !scanState.autoFeed && (
              <DropdownMenuItem
                disabled={actionsDisabled}
                onClick={() => scan.mutate({ kind: "action", action: "feed" })}
              >
                <IconArrowRight />
                {tSettings("raspberryPis.feed")}
              </DropdownMenuItem>
            )}
            {(controls.canPause || controls.canResume) && scanState && (
              <DropdownMenuCheckboxItem
                checked={scanState.autoFeed}
                disabled={actionsDisabled}
                onCheckedChange={(autoFeed) => scan.mutate({ kind: "settings", body: { autoFeed } })}
              >
                {tSettings("raspberryPis.autoFeedLabel")}
              </DropdownMenuCheckboxItem>
            )}
            {controls.canStop && (
              <DropdownMenuItem disabled={actionsDisabled} onClick={() => scan.mutate({ kind: "stop" })}>
                <IconPlayerStop />
                {tSettings("raspberryPis.stop")}
              </DropdownMenuItem>
            )}
            {(controls.canPause || controls.canResume || controls.canStop) && <DropdownMenuSeparator />}
            <DropdownMenuItem onClick={() => navigate(SETTINGS_PATHS["raspberry-pis"])}>
              <IconSettings />
              {t("hub.manage")}
            </DropdownMenuItem>
          </>
        }
      />
      <RaspberryPiRunDialog host={host} open={isStartingRun} onOpenChange={setIsStartingRun} />
    </>
  );
}
