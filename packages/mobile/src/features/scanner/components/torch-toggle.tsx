import { useTranslation } from "react-i18next";
import { IconButton } from "@/components/ui/icon-button";
import { CAMERA_CONTROL_SIZE } from "@/lib/constants/scanner";
import type { TorchToggleProps } from "@/lib/interfaces/scanner";

export function TorchToggle({ torch, variant = "camera" }: TorchToggleProps) {
  const { t } = useTranslation();
  if (!torch.hasTorch) return null;
  return (
    <IconButton
      icon={torch.isOn ? "torchOn" : "torchOff"}
      variant={variant}
      size={CAMERA_CONTROL_SIZE}
      selected={torch.isOn}
      accessibilityLabel={t("scan.torch.label")}
      onPress={torch.toggle}
    />
  );
}
