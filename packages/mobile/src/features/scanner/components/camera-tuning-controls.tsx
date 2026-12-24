import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { SliderField } from "@/components/ui/slider-field";
import { SwitchRow } from "@/components/ui/switch-row";
import { CAMERA_LENS_POSITION_STEP, CAMERA_ZOOM_STEP } from "@/lib/constants/scanner";
import { SPACING } from "@/lib/constants/theme";
import type { CameraTuningControlsProps } from "@/lib/interfaces/scanner";

export function CameraTuningControls({ tuning }: CameraTuningControlsProps) {
  const { t } = useTranslation();
  if (!tuning.isAvailable) return null;
  return (
    <View style={{ gap: SPACING.md }}>
      {tuning.canZoom ? (
        <SliderField
          label={t("scan.cameraTuning.zoom")}
          valueLabel={t("scan.cameraTuning.zoomValue", { value: tuning.zoom.toFixed(1) })}
          accessibilityLabel={t("scan.cameraTuning.zoom")}
          min={tuning.minimumZoom}
          max={tuning.maximumZoom}
          step={CAMERA_ZOOM_STEP}
          value={tuning.zoom}
          onValueChange={tuning.setZoom}
        />
      ) : null}
      {tuning.canLockFocus ? (
        <SwitchRow
          title={t("scan.cameraTuning.lockFocus")}
          description={t("scan.cameraTuning.lockFocusDescription")}
          value={tuning.isFocusLocked}
          onValueChange={tuning.setFocusLocked}
        />
      ) : null}
      {tuning.isFocusLocked && tuning.lensPosition !== null ? (
        <SliderField
          label={t("scan.cameraTuning.focus")}
          valueLabel={t("scan.cameraTuning.percent", { value: Math.round(tuning.lensPosition * 100) })}
          accessibilityLabel={t("scan.cameraTuning.focus")}
          min={0}
          max={1}
          step={CAMERA_LENS_POSITION_STEP}
          value={tuning.lensPosition}
          onValueChange={tuning.setLensPosition}
        />
      ) : null}
      {tuning.isFocusLocked ? (
        <Button
          size="sm"
          variant="secondary"
          icon="refresh"
          label={tuning.isFocusing ? t("scan.cameraTuning.focusing") : t("scan.cameraTuning.focusAgain")}
          disabled={tuning.isFocusing}
          onPress={tuning.focusAgain}
        />
      ) : null}
      {tuning.hasFocusFailed ? (
        <AppText size="xs" tone="destructive" accessibilityRole="alert" accessibilityLiveRegion="polite">
          {t("scan.cameraTuning.focusFailed")}
        </AppText>
      ) : null}
    </View>
  );
}
