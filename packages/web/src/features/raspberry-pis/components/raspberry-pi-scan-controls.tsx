import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { useRaspberryPiScan } from "@/features/raspberry-pis/api/use-raspberry-pis";
import type { RaspberryPiScanControlsProps } from "@/lib/interfaces/raspberry-pis";
import { piHostScanControls } from "@magic-vault/shared";
import {
  IconHandStop,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlayerStop,
  IconPlayerTrackNext,
} from "@tabler/icons-react";
import { SecondAttemptActions } from "@/features/scanner/components/second-attempt-actions";
import { useTranslation } from "react-i18next";

export function RaspberryPiScanControls({ host, onStartRun }: RaspberryPiScanControlsProps) {
  const { t } = useTranslation("settings");
  const scan = useRaspberryPiScan(host.guid);
  const controls = piHostScanControls(host);
  const scanState = host.scanState;
  const autoFeedId = `raspberry-pi-auto-feed-${host.guid}`;
  const isBusy = scan.isPending;
  const isActive = controls.canPause || controls.canResume;
  const canStartRun = !!onStartRun && host.connected && (controls.statusKey === "idle" || controls.statusKey === "error");

  return (
    <>
      {isActive && scanState && (
        <Field orientation="horizontal" className="max-w-sm">
          <FieldLabel htmlFor={autoFeedId}>{t("raspberryPis.autoFeedLabel")}</FieldLabel>
          <Switch
            id={autoFeedId}
            checked={scanState.autoFeed}
            disabled={isBusy}
            onCheckedChange={(autoFeed) => scan.mutate({ kind: "settings", body: { autoFeed } })}
          />
        </Field>
      )}
      <div className="flex flex-wrap gap-1.5 empty:hidden">
        {canStartRun && (
          <Button type="button" onClick={onStartRun}>
            <IconPlayerPlay />
            {t("raspberryPis.startRun")}
          </Button>
        )}
        {controls.canPause && (
          <Button
            type="button"
            variant="outline"
            disabled={isBusy}
            onClick={() => scan.mutate({ kind: "action", action: "pause" })}
          >
            <IconPlayerPause />
            {t("raspberryPis.pause")}
          </Button>
        )}
        {controls.secondAttemptHold ? (
          <SecondAttemptActions
            disabled={isBusy}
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
              type="button"
              variant="outline"
              disabled={isBusy}
              onClick={() => scan.mutate({ kind: "action", action: "resume" })}
            >
              <IconPlayerPlay />
              {t("raspberryPis.resume")}
            </Button>
          )
        )}
        {controls.canPause && scanState && !scanState.autoFeed && (
          <Button
            type="button"
            variant="outline"
            disabled={isBusy}
            onClick={() => scan.mutate({ kind: "action", action: "feed" })}
          >
            <IconPlayerTrackNext />
            {t("raspberryPis.feed")}
          </Button>
        )}
        {controls.canStop && (
          <Button type="button" variant="outline" disabled={isBusy} onClick={() => scan.mutate({ kind: "stop" })}>
            <IconPlayerStop />
            {t("raspberryPis.stop")}
          </Button>
        )}
        {controls.canEmergencyStop && (
          <Button
            type="button"
            variant="destructive"
            onClick={() => scan.mutate({ kind: "action", action: "emergency-stop" })}
          >
            <IconHandStop />
            {t("raspberryPis.emergencyStop")}
          </Button>
        )}
      </div>
    </>
  );
}
