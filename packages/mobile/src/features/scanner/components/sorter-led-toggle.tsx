import { useTranslation } from "react-i18next";
import { IconButton } from "@/components/ui/icon-button";
import { CAMERA_CONTROL_SIZE } from "@/lib/constants/scanner";
import type { SorterLedToggleButtonProps } from "@/lib/interfaces/scanner";

export function SorterLedToggle({ leds }: SorterLedToggleButtonProps) {
  const { t } = useTranslation();
  if (!leds) return null;
  return (
    <IconButton
      icon={leds.isOn ? "sorterLedsOn" : "sorterLedsOff"}
      variant="camera"
      size={CAMERA_CONTROL_SIZE}
      selected={leds.isOn}
      accessibilityLabel={t("scan.sorterLeds.label")}
      onPress={leds.toggle}
    />
  );
}
