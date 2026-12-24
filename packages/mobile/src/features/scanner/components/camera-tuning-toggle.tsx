import { useTranslation } from "react-i18next";
import { IconButton } from "@/components/ui/icon-button";
import { CAMERA_CONTROL_SIZE } from "@/lib/constants/scanner";
import type { CameraTuningToggleProps } from "@/lib/interfaces/scanner";

export function CameraTuningToggle({ tuning, isOpen, onToggle }: CameraTuningToggleProps) {
  const { t } = useTranslation();
  if (!tuning.isAvailable) return null;
  return (
    <IconButton
      icon={isOpen ? "close" : "zoomIn"}
      variant="camera"
      size={CAMERA_CONTROL_SIZE}
      selected={isOpen}
      accessibilityLabel={t("scan.cameraTuning.title")}
      onPress={onToggle}
    />
  );
}
