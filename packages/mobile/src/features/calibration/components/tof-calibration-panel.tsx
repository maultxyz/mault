import { View } from "react-native";
import { useTranslation } from "react-i18next";
import {
  TOF_RANGE_MAX_MM,
  TOF_RANGE_MIN_MM,
  type ToFCalibrationPanelProps,
  type ToFRange,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { SectionHeader } from "@/components/ui/section-header";
import { SliderField } from "@/components/ui/slider-field";
import { Surface } from "@/components/ui/surface";
import { SPACING } from "@/lib/constants/theme";

export function ToFCalibrationPanel({
  snapshot, moduleCount, disabled, onChange, onRetry,
}: ToFCalibrationPanelProps) {
  const { t } = useTranslation();
  const renderSensor = (module: number, label: string, range?: ToFRange) => (
    <Surface key={module} style={{ gap: SPACING.md }}>
      <AppText weight="semibold" accessibilityRole="header">{label}</AppText>
      {!range ? (
        <AppText size="xs" tone="secondary">{t("calibration.tof.unavailable")}</AppText>
      ) : !range.tof ? (
        <AppText size="xs" tone="secondary">{t("calibration.tof.irFallback")}</AppText>
      ) : (
        <>
          <SliderField
            label={t("calibration.tof.lower")}
            description={t("calibration.tof.lowerDescription")}
            valueLabel={t("calibration.tof.millimeters", { value: range.lower })}
            accessibilityLabel={`${label}: ${t("calibration.tof.lower")}`}
            min={TOF_RANGE_MIN_MM}
            max={Math.max(range.upper, TOF_RANGE_MIN_MM + 1)}
            value={range.lower}
            step={1}
            numberInput={{ unit: "mm" }}
            disabled={disabled || snapshot.saving || range.upper === TOF_RANGE_MIN_MM}
            onValueChange={(value) => onChange(module, "lower", value)}
          />
          <SliderField
            label={t("calibration.tof.upper")}
            description={t("calibration.tof.upperDescription")}
            valueLabel={t("calibration.tof.millimeters", { value: range.upper })}
            accessibilityLabel={`${label}: ${t("calibration.tof.upper")}`}
            min={Math.min(range.lower, TOF_RANGE_MAX_MM - 1)}
            max={TOF_RANGE_MAX_MM}
            value={range.upper}
            step={1}
            numberInput={{ unit: "mm" }}
            disabled={disabled || snapshot.saving || range.lower === TOF_RANGE_MAX_MM}
            onValueChange={(value) => onChange(module, "upper", value)}
          />
        </>
      )}
    </Surface>
  );
  return (
    <View style={{ gap: SPACING.md }}>
      <SectionHeader title={t("calibration.tof.title")} />
      <AppText size="xs" tone="secondary">{t("calibration.tof.description")}</AppText>
      <Callout title={t("calibration.tof.instructions")} />
      {snapshot.status === "loading" && <AppText accessibilityLiveRegion="polite">{t("calibration.tof.loading")}</AppText>}
      {snapshot.status === "unsupported" && <Callout title={t("calibration.tof.unsupported")} />}
      {snapshot.status === "error" && (
        <Callout
          tone="destructive"
          title={t("calibration.tof.loadFailed")}
          action={<Button size="sm" label={t("calibration.tof.retry")} onPress={onRetry} />}
        />
      )}
      {snapshot.status === "ready" && snapshot.draft && (
        <>
          {!snapshot.draft.enabled && (snapshot.draft.hopper.tof || snapshot.draft.modules.some((range) => range.tof)) && (
            <Callout tone="warning" title={t("calibration.tof.notEnabled")} />
          )}
          {renderSensor(0, t("calibration.tof.hopper"), snapshot.draft.hopper)}
          {Array.from({ length: moduleCount }, (_, index) =>
            renderSensor(index + 1, t("calibration.moduleLabel", { module: index + 1 }), snapshot.draft?.modules[index]))}
          {snapshot.saveError && <Callout tone="destructive" title={t("calibration.tof.saveFailed")} />}
        </>
      )}
    </View>
  );
}
