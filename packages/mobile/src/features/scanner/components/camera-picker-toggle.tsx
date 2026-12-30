import { useState } from "react";
import { useTranslation } from "react-i18next";
import { IconButton } from "@/components/ui/icon-button";
import { OptionSheet } from "@/components/ui/option-sheet";
import { CAMERA_CONTROL_SIZE } from "@/lib/constants/scanner";
import type { CameraPickerToggleProps } from "@/lib/interfaces/scanner";

export function CameraPickerToggle({ camera, variant = "camera" }: CameraPickerToggleProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  if (camera.devices.length < 2) return null;
  return (
    <>
      <IconButton
        icon="camera"
        variant={variant}
        size={CAMERA_CONTROL_SIZE}
        accessibilityLabel={t("scan.options.chooseCamera")}
        onPress={() => setIsOpen(true)}
      />
      <OptionSheet
        visible={isOpen}
        title={t("scan.options.camera")}
        options={camera.devices.map((device, index) => ({
          value: device.id,
          label: device.localizedName || t("scan.options.cameraFallback", { number: index + 1 }),
        }))}
        selected={camera.device ? [camera.device.id] : []}
        onSelect={(id) => {
          setIsOpen(false);
          camera.select(id);
        }}
        onClose={() => setIsOpen(false)}
      />
    </>
  );
}
