import { StyleSheet, View } from "react-native";
import { CameraColorScope } from "@/features/scanner/components/camera-color-scope";
import { SCREEN_GUTTER } from "@/lib/constants/theme";
import type { CameraEmptyStateFrameProps } from "@/lib/interfaces/scanner";

export function CameraEmptyStateFrame({ children }: CameraEmptyStateFrameProps) {
  return (
    <CameraColorScope>
      <View style={[StyleSheet.absoluteFill, { justifyContent: "center", padding: SCREEN_GUTTER }]}>{children}</View>
    </CameraColorScope>
  );
}
