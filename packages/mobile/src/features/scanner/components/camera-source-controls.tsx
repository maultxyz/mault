import { View } from "react-native";
import { CameraPickerToggle } from "@/features/scanner/components/camera-picker-toggle";
import { TorchBrightness } from "@/features/scanner/components/torch-brightness";
import { TorchToggle } from "@/features/scanner/components/torch-toggle";
import { SPACING } from "@/lib/constants/theme";
import type { CameraSourceControlsProps } from "@/lib/interfaces/scanner";

export function CameraSourceControls({ camera, torch }: CameraSourceControlsProps) {
  if (camera.devices.length < 2 && !torch.hasTorch) return null;
  return (
    <View style={{ gap: SPACING.sm }}>
      <View style={{ flexDirection: "row", justifyContent: "center", gap: SPACING.sm }}>
        <CameraPickerToggle camera={camera} variant="neutral" />
        <TorchToggle torch={torch} variant="neutral" />
      </View>
      <TorchBrightness torch={torch} />
    </View>
  );
}
