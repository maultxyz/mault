import { indexAtX, sparklinePaths, sparklinePoints } from "@magic-vault/shared";
import { useId, useState } from "react";
import { View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";
import { useTheme } from "@/hooks/use-theme";
import { CARD_PRICE_HISTORY_SCRUB_ACTIVATION_OFFSET, CARD_PRICE_HISTORY_SPARKLINE } from "@/lib/constants/cards";
import type { PriceHistorySparklineProps } from "@/lib/interfaces/cards";

export function PriceHistorySparkline({
  values,
  selectedIndex,
  onSelectedIndexChange,
  accessibilityLabel,
  accessibilityValueText,
}: PriceHistorySparklineProps) {
  const colors = useTheme();
  const gradientId = useId();
  const { width: minWidth, height, verticalPadding, strokeWidth, dotRadius } = CARD_PRICE_HISTORY_SPARKLINE;
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const width = Math.max(minWidth, measuredWidth);
  const selectAt = (x: number) => onSelectedIndexChange(indexAtX(x, width, values.length));
  const scrub = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX([-CARD_PRICE_HISTORY_SCRUB_ACTIVATION_OFFSET, CARD_PRICE_HISTORY_SCRUB_ACTIVATION_OFFSET])
    .onBegin((event) => selectAt(event.x))
    .onUpdate((event) => selectAt(event.x));

  const plotHeight = height - verticalPadding * 2;
  const paths = sparklinePaths(values, width, plotHeight, verticalPadding);
  const selectedPoint = sparklinePoints(values, width, plotHeight, verticalPadding)[selectedIndex];
  const lastIndex = values.length - 1;
  const step = (delta: number) => onSelectedIndexChange(Math.max(0, Math.min(lastIndex, selectedIndex + delta)));

  return (
    <GestureDetector gesture={scrub}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ text: accessibilityValueText }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(event) => step(event.nativeEvent.actionName === "increment" ? 1 : -1)}
        onLayout={(event) => setMeasuredWidth(event.nativeEvent.layout.width)}
        style={{ flex: 1, minWidth, height }}
      >
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.primaryText} stopOpacity={0.22} />
              <Stop offset="1" stopColor={colors.primaryText} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {paths ? (
            <>
              <Path d={`${paths.line} L ${width} ${height} L 0 ${height} Z`} fill={`url(#${gradientId})`} />
              <Path
                d={paths.line}
                fill="none"
                stroke={colors.primaryText}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          ) : null}
          {selectedPoint ? (
            <Circle
              cx={selectedPoint.x}
              cy={selectedPoint.y}
              r={dotRadius}
              fill={colors.primaryText}
              stroke={colors.card}
              strokeWidth={1.5}
            />
          ) : null}
        </Svg>
      </View>
    </GestureDetector>
  );
}
