import { useIsFocused } from "expo-router";
import { useRef } from "react";
import { StyleSheet } from "react-native";
import { Camera, type CameraRef, useCameraDevice, usePhotoOutput } from "react-native-vision-camera";
import { useLiveCorners } from "@/features/scanner/api/use-live-corners";
import { useLiveFrameSource } from "@/features/scanner/api/use-live-frame-source";
import { DetectedOutline } from "@/features/scanner/components/detected-outline";
import { ScanRegionDragSurface } from "@/features/calibration/components/scan-region-drag-surface";
import { useAppState } from "@/hooks/use-app-state";
import { useTheme } from "@/hooks/use-theme";
import { CAMERA_ASPECT_RATIO, CAPTURE_TARGET_RESOLUTION } from "@/lib/constants/scanner";
import type { ScanRegionEditorProps } from "@/lib/interfaces/calibration";

export function ScanRegionEditor({ region, onChange, isDetectionPaused = false }: ScanRegionEditorProps) {
  const colors = useTheme();
  const focused = useIsFocused();
  const appState = useAppState();
  const device = useCameraDevice("back");
  const photoOutput = usePhotoOutput({ targetResolution: CAPTURE_TARGET_RESOLUTION, qualityPrioritization: "speed" });
  const cameraRef = useRef<CameraRef>(null);
  const active = focused && appState === "active" && !!device;
  const { liveFrameOutput, grabLiveFrame } = useLiveFrameSource(cameraRef);
  const corners = useLiveCorners(grabLiveFrame, active && !isDetectionPaused, false);
  return (
    <ScanRegionDragSurface region={region} onChange={onChange} aspectRatio={CAMERA_ASPECT_RATIO}>
      {device && focused ? (
        <Camera
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={active}
          outputs={liveFrameOutput ? [photoOutput, liveFrameOutput] : [photoOutput]}
          resizeMode="cover"
        />
      ) : null}
      {corners ? <DetectedOutline corners={corners} color={colors.primary} /> : null}
    </ScanRegionDragSurface>
  );
}
