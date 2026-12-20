import { InfoTooltip } from "@/components/info-tooltip";
import { Button } from "@/components/ui/button";
import type { FoilLightingCalibrationStackProps } from "@/lib/interfaces/calibration";
import { IconLoader2, IconPlayerPlay, IconPlayerStop } from "@tabler/icons-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function FoilLightingCalibrationStack({
  finish,
  measuredCount,
  runningFinish,
  isStopRequested,
  canRun,
  onRun,
  onStop,
}: FoilLightingCalibrationStackProps) {
  const { t } = useTranslation("calibration");
  const headingId = useId();
  const isRunning = runningFinish === finish;

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-1.5 border-t pt-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <h3 id={headingId} className="text-xs font-medium">
            {t(`foilLightingCalibration.stacks.${finish}.heading`)}
          </h3>
          <InfoTooltip
            description={t(`foilLightingCalibration.stacks.${finish}.help`)}
          />
        </div>
        <span className="text-xs text-foreground/70 tabular-nums">
          {t("foilLightingCalibration.measuredCount", { count: measuredCount })}
        </span>
      </div>
      {isRunning ? (
        <Button
          type="button"
          variant="outline"
          className="self-start"
          disabled={isStopRequested}
          onClick={onStop}
        >
          {isStopRequested ? (
            <IconLoader2 className="animate-spin motion-reduce:animate-none" />
          ) : (
            <IconPlayerStop />
          )}
          {isStopRequested
            ? t("foilLightingCalibration.stopping")
            : t("foilLightingCalibration.stop")}
        </Button>
      ) : (
        <Button
          type="button"
          variant="outline"
          className="self-start"
          disabled={!canRun || runningFinish !== null}
          onClick={() => onRun(finish)}
        >
          <IconPlayerPlay />
          {measuredCount > 0
            ? t(`foilLightingCalibration.stacks.${finish}.runMore`)
            : t(`foilLightingCalibration.stacks.${finish}.run`)}
        </Button>
      )}
    </section>
  );
}
