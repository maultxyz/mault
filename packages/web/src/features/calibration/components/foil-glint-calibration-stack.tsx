import { Button } from "@/components/ui/button";
import type { FoilGlintCalibrationStackProps } from "@/lib/interfaces/calibration";
import { IconLoader2, IconPlayerPlay, IconPlayerStop } from "@tabler/icons-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function FoilGlintCalibrationStack({
  finish,
  measuredCount,
  runningFinish,
  isStopRequested,
  canRun,
  onRun,
  onStop,
}: FoilGlintCalibrationStackProps) {
  const { t } = useTranslation("calibration");
  const headingId = useId();
  const isRunning = runningFinish === finish;

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-1.5 rounded-lg bg-foreground/6 p-2.5"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h3 id={headingId} className="text-xs font-medium">
          {t(`foilLightingCalibration.stacks.${finish}.heading`)}
        </h3>
        <span className="text-xs text-foreground/70 tabular-nums">
          {t("foilLightingCalibration.measuredCount", { count: measuredCount })}
        </span>
      </div>
      <p className="text-xs text-foreground/70">
        {t(`foilLightingCalibration.stacks.${finish}.help`)}
      </p>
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
