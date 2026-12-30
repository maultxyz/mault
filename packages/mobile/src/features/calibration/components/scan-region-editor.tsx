import { useIsFocused } from "expo-router";
import { useRef } from "react";
import { StyleSheet, View } from "react-native";
import { Camera, type CameraRef, useCameraDevice, usePhotoOutput } from "react-native-vision-camera";
import { useCameraChoice } from "@/features/scanner/api/use-camera-choice";
import { useCameraFrameAspectRatio } from "@/features/scanner/api/use-camera-frame-aspect-ratio";
import { useCameraToolsEnabled } from "@/features/scanner/api/use-camera-tools-enabled";
import { useCameraTuning } from "@/features/scanner/api/use-camera-tuning";
import { useLiveCorners } from "@/features/scanner/api/use-live-corners";
import { useLiveFrameSource } from "@/features/scanner/api/use-live-frame-source";
import { CameraTuningControls } from "@/features/scanner/components/camera-tuning-controls";
import { DetectedOutline } from "@/features/scanner/components/detected-outline";
import { ScanRegionDragSurface } from "@/features/calibration/components/scan-region-drag-surface";
import { useAppState } from "@/hooks/use-app-state";
import { useTheme } from "@/hooks/use-theme";
import { CAPTURE_TARGET_RESOLUTION } from "@/lib/constants/scanner";
import { SPACING } from "@/lib/constants/theme";
import type { ScanRegionEditorProps } from "@/lib/interfaces/calibration";

export function ScanRegionEditor({ region, onChange, isDetectionPaused = false }: ScanRegionEditorProps) {
  const colors = useTheme();
  const focused = useIsFocused();
  const appState = useAppState();
  const backCamera = useCameraDevice("back");
  const cameraChoice = useCameraChoice();
  const usesScanCamera = useCameraToolsEnabled();
  const device = usesScanCamera ? cameraChoice.device : backCamera;
  const photoOutput = usePhotoOutput({ targetResolution: CAPTURE_TARGET_RESOLUTION, qualityPrioritization: "speed" });
  const cameraRef = useRef<CameraRef>(null);
  const frameAspectRatio = useCameraFrameAspectRatio();
  const cameraTuning = useCameraTuning(device, cameraRef);
  const active = focused && appState === "active" && !!device;
  const { liveFrameOutput, grabLiveFrame } = useLiveFrameSource(cameraRef);
  const corners = useLiveCorners(grabLiveFrame, active && !isDetectionPaused, false);
  return (
    <View style={{ gap: SPACING.md }}>
      <ScanRegionDragSurface region={region} onChange={onChange} aspectRatio={frameAspectRatio}>
        {device && focused ? (
          <Camera
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            device={device}
            isActive={active}
            outputs={liveFrameOutput ? [photoOutput, liveFrameOutput] : [photoOutput]}
            resizeMode="cover"
            orientationSource="interface"
            zoom={cameraTuning.appliedZoom}
            onStarted={cameraTuning.onCameraStarted}
          />
        ) : null}
        {corners ? <DetectedOutline corners={corners} color={colors.primary} /> : null}
      </ScanRegionDragSurface>
      <CameraTuningControls tuning={cameraTuning} />
    </View>
  );
}
