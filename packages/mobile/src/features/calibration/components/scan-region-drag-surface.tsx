import { useMemo, useRef, useState } from "react";
import { PanResponder, View } from "react-native";
import { ScanRegionOverlay } from "@/features/scanner/components/scan-region-overlay";
import { useTheme } from "@/hooks/use-theme";
import { RADIUS } from "@/lib/constants/theme";
import type { ScanRegionDragSurfaceProps } from "@/lib/interfaces/calibration";

export function ScanRegionDragSurface({ region, onChange, aspectRatio, children }: ScanRegionDragSurfaceProps) {
  const colors = useTheme();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const latest = useRef({ region, onChange, size });
  latest.current = { region, onChange, size };
  const startRef = useRef(region);

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          startRef.current = latest.current.region;
        },
        onPanResponderMove: (_, gesture) => {
          const { width, height } = latest.current.size;
          if (width <= 0 || height <= 0) return;
          latest.current.onChange({
            ...startRef.current,
            offsetX: startRef.current.offsetX + gesture.dx / width,
            offsetY: startRef.current.offsetY + gesture.dy / height,
          });
        },
      }),
    [],
  );

  return (
    <View
      {...responder.panHandlers}
      onLayout={(event) => setSize(event.nativeEvent.layout)}
      style={{
        width: "100%",
        aspectRatio,
        borderRadius: RADIUS.md,
        overflow: "hidden",
        backgroundColor: colors.camera,
      }}
    >
      {children}
      <ScanRegionOverlay region={region} frameAspect={aspectRatio} strokeColor={colors.onCamera} />
    </View>
  );
}
