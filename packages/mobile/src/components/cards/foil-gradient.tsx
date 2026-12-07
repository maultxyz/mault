import { useId } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { FOIL_GRADIENT_STOPS } from "@/lib/constants/ui";
import type { FoilGradientProps } from "@/lib/interfaces/ui";

export function FoilGradient({ borderRadius }: FoilGradientProps) {
  const id = useId();
  return (
    <View pointerEvents="none" accessible={false} style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            {FOIL_GRADIENT_STOPS.map((stop) => (
              <Stop key={stop.offset} offset={stop.offset} stopColor={stop.color} />
            ))}
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" rx={borderRadius} ry={borderRadius} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
