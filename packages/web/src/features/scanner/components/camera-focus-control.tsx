import { BrowserCameraSettingBadge } from "@/features/scanner/components/browser-camera-setting-badge";
import { InfoTooltip } from "@/components/info-tooltip";
import { SliderNumberInput } from "@/components/slider-number-input";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useCameraContext } from "@/features/scanner/api/use-camera";
import { currentFocusDistance } from "@/features/scanner/lib/camera-focus";
import { browserMustUsePiCamera, isPiRelayTrack, lockTrackFocus } from "@/features/scanner/lib/pi-camera";
import type { CameraFocusControlProps } from "@/lib/interfaces/scanner";
import { cn } from "@/lib/utils";
import { useEffect, useId, useRef } from "react";
import { useTranslation } from "react-i18next";

export function CameraFocusControl({ className, onFocusChange, previewOnly = false, disabled = false }: CameraFocusControlProps) {
  const { t } = useTranslation("scanner");
  const focusLabelId = useId();
  const autoLabelId = useId();
  const { stream, selectedCameraId, focusRange, focusDistance, setFocusDistance, applyFocusDistance } =
    useCameraContext();
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  if (!focusRange) return null;

  const changeFocus = onFocusChange ?? setFocusDistance;
  const isAuto = focusDistance === null;
  const midpoint = (focusRange.min + focusRange.max) / 2;

  const handleAutoChange = async (auto: boolean) => {
    if (auto) {
      changeFocus(null);
      return;
    }
    const track = stream?.getVideoTracks()[0];
    if (!browserMustUsePiCamera() && !(track && isPiRelayTrack(track))) {
      changeFocus((track && currentFocusDistance(track)) ?? midpoint);
      return;
    }
    try {
      const position = await lockTrackFocus(track, midpoint, selectedCameraId, !previewOnly);
      if (!mounted.current) {
        if (previewOnly) await applyFocusDistance(focusDistance, false);
        return;
      }
      changeFocus(position);
    } catch {
      if (previewOnly) {
        if (mounted.current) changeFocus(focusDistance);
        else void applyFocusDistance(focusDistance, false).catch(() => {});
      }
    }
  };

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-medium">
          <span id={focusLabelId}>{t("cameraFocus.label")}</span>
          <InfoTooltip
            description={isAuto ? t("cameraFocus.autoOnHelp") : t("cameraFocus.autoOffHelp")}
          />
          <BrowserCameraSettingBadge />
        </span>
        <span className="flex items-center gap-3">
          <SliderNumberInput
            ariaLabelledBy={focusLabelId}
            value={focusDistance ?? midpoint}
            min={focusRange.min}
            max={focusRange.max}
            decimals={(focusRange.step || (focusRange.max - focusRange.min) / 100) < 1 ? 2 : 0}
            disabled={isAuto || disabled}
            onCommit={changeFocus}
          />
          <label className="flex items-center gap-1.5 text-xs text-foreground/70">
            <span id={autoLabelId}>{t("cameraFocus.auto")}</span>
            <Switch
              aria-labelledby={`${focusLabelId} ${autoLabelId}`}
              disabled={disabled}
              checked={isAuto}
              onCheckedChange={handleAutoChange}
            />
          </label>
        </span>
      </div>
      <Slider
        aria-labelledby={focusLabelId}
        min={focusRange.min}
        max={focusRange.max}
        step={focusRange.step || (focusRange.max - focusRange.min) / 100}
        value={focusDistance ?? midpoint}
        disabled={isAuto || disabled}
        onValueChange={changeFocus}
      />
    </div>
  );
}
