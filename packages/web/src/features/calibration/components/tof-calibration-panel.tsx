import { Callout } from "@/components/callout";
import { SettingsSection } from "@/components/settings-section";
import { SliderField } from "@/components/slider-field";
import { Button } from "@/components/ui/button";
import {
  TOF_RANGE_MAX_MM,
  TOF_RANGE_MIN_MM,
  type ToFCalibrationPanelProps,
  type ToFRange,
} from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function ToFCalibrationPanel({
  snapshot, moduleCount, disabled, onChange, onRetry,
}: ToFCalibrationPanelProps) {
  const { t } = useTranslation("calibration");
  const renderSensor = (module: number, label: string, range?: ToFRange) => (
    <div key={module} role="group" aria-label={label} className="flex flex-col gap-3 border-t pt-3">
      <h3 className="text-sm font-semibold">{label}</h3>
      {!range ? (
        <p className="text-sm text-foreground/70">{t("tof.unavailable")}</p>
      ) : !range.tof ? (
        <p className="text-sm text-foreground/70">{t("tof.irFallback")}</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <SliderField
            label={t("tof.lower")}
            description={t("tof.lowerDescription")}
            valueLabel={t("tof.millimeters", { value: range.lower })}
            min={TOF_RANGE_MIN_MM}
            max={Math.max(range.upper, TOF_RANGE_MIN_MM + 1)}
            value={range.lower}
            numberInput={{ unit: "mm" }}
            disabled={disabled || snapshot.saving || range.upper === TOF_RANGE_MIN_MM}
            onValueChange={(value) => onChange(module, "lower", value)}
          />
          <SliderField
            label={t("tof.upper")}
            description={t("tof.upperDescription")}
            valueLabel={t("tof.millimeters", { value: range.upper })}
            min={Math.min(range.lower, TOF_RANGE_MAX_MM - 1)}
            max={TOF_RANGE_MAX_MM}
            value={range.upper}
            numberInput={{ unit: "mm" }}
            disabled={disabled || snapshot.saving || range.lower === TOF_RANGE_MAX_MM}
            onValueChange={(value) => onChange(module, "upper", value)}
          />
        </div>
      )}
    </div>
  );
  return (
    <SettingsSection heading={t("tof.title")} description={t("tof.description")}>
      {snapshot.status === "loading" && <p role="status">{t("tof.loading")}</p>}
      {snapshot.status === "unsupported" && <Callout>{t("tof.unsupported")}</Callout>}
      {snapshot.status === "error" && (
        <Callout>
          <span role="alert">{t("tof.loadFailed")}</span>{" "}
          <Button variant="outline" onClick={onRetry}>{t("tof.retry")}</Button>
        </Callout>
      )}
      {snapshot.status === "ready" && snapshot.draft && (
        <>
          {!snapshot.draft.enabled && (snapshot.draft.hopper.tof || snapshot.draft.modules.some((range) => range.tof)) && (
            <Callout>{t("tof.notEnabled")}</Callout>
          )}
          {Array.from({ length: moduleCount }, (_, index) =>
            renderSensor(index + 1, t("moduleLabel", { module: index + 1 }), snapshot.draft?.modules[index]))}
          {renderSensor(0, t("tof.hopper"), snapshot.draft.hopper)}
          {snapshot.saveError && <p role="alert">{t("tof.saveFailed")}</p>}
        </>
      )}
    </SettingsSection>
  );
}
