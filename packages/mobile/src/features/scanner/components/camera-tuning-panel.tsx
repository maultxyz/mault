import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { CameraColorScope } from "@/features/scanner/components/camera-color-scope";
import { CameraTuningControls } from "@/features/scanner/components/camera-tuning-controls";
import { useTheme } from "@/hooks/use-theme";
import { CONTROL_RADIUS, SPACING } from "@/lib/constants/theme";
import type { CameraTuningPanelProps } from "@/lib/interfaces/scanner";

export function CameraTuningPanel({ tuning, onCheckPrinting }: CameraTuningPanelProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  if (!tuning.isAvailable) return null;
  return (
    <CameraColorScope>
      <View
        style={{
          gap: SPACING.md,
          padding: SPACING.md,
          borderRadius: CONTROL_RADIUS,
          borderCurve: "continuous",
          backgroundColor: colors.cameraScrim,
        }}
      >
        <CameraTuningControls tuning={tuning} />
        {onCheckPrinting ? (
          <Button
            size="sm"
            variant="secondary"
            icon="test"
            label={t("scan.cameraTuning.checkPrinting")}
            onPress={onCheckPrinting}
          />
        ) : null}
      </View>
    </CameraColorScope>
  );
}
