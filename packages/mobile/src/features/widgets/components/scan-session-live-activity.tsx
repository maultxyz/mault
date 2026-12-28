import { HStack, Image, Spacer, Text, VStack } from "@expo/ui/swift-ui";
import {
  accessibilityHidden,
  accessibilityLabel,
  activityBackgroundTint,
  contentTransition,
  font,
  foregroundStyle,
  lineLimit,
  monospacedDigit,
  padding,
} from "@expo/ui/swift-ui/modifiers";
import { createLiveActivity, type LiveActivityEnvironment } from "expo-widgets";
import { SCAN_SESSION_LIVE_ACTIVITY_NAME } from "@/lib/constants/live-activity";
import type { ScanSessionLiveActivityProps } from "@/lib/interfaces/live-activity";

const scanSessionLayout = (props: ScanSessionLiveActivityProps, environment: LiveActivityEnvironment) => {
  "widget";
  const secondary = foregroundStyle({ type: "hierarchical", style: "secondary" });
  const isDark = environment.colorScheme === "dark";
  const ink = isDark ? "#e3e4e8" : "#1f2430";
  const soft = isDark ? "#a9aeb8" : "#565e6b";
  const accent = isDark ? "#8892ff" : "#4943cc";
  const islandAccent = "#8892ff";
  const status = props.isRunning ? (isDark ? "#7bf1a8" : "#016630") : soft;
  const statusSymbol = props.isRunning ? "dot.radiowaves.left.and.right" : "pause.circle.fill";
  const place = [props.binLabel, props.collectionName].filter(Boolean).join(" · ");
  const count = String(props.scannedCount);
  return {
    banner: (
      <HStack
        spacing={14}
        modifiers={[padding({ horizontal: 18, vertical: 14 }), activityBackgroundTint(isDark ? "#1b1c30" : "#eeefff")]}
      >
        <VStack alignment="leading" spacing={3}>
          <HStack spacing={5}>
            <Image systemName={statusSymbol} size={12} color={status} modifiers={[accessibilityHidden()]} />
            <Text modifiers={[font({ textStyle: "footnote", weight: "semibold", design: "rounded" }), foregroundStyle(status), lineLimit(1)]}>
              {props.statusLabel}
            </Text>
          </HStack>
          <Text modifiers={[font({ textStyle: "headline", weight: "bold", design: "rounded" }), foregroundStyle(ink), lineLimit(1)]}>
            {props.lastCardLabel}
          </Text>
          {place ? (
            <Text modifiers={[font({ textStyle: "footnote", weight: "medium", design: "rounded" }), foregroundStyle(soft), lineLimit(1)]}>
              {place}
            </Text>
          ) : null}
        </VStack>
        <Spacer />
        <Text
          modifiers={[
            font({ textStyle: "largeTitle", weight: "bold", design: "rounded" }),
            foregroundStyle(accent),
            monospacedDigit(),
            lineLimit(1),
            contentTransition("numericText"),
            accessibilityLabel(props.scannedCountLabel),
          ]}
        >
          {count}
        </Text>
      </HStack>
    ),
    compactLeading: <Image systemName={statusSymbol} color={islandAccent} />,
    compactTrailing: (
      <Text modifiers={[font({ textStyle: "body", weight: "bold", design: "rounded" }), monospacedDigit(), contentTransition("numericText")]}>
        {count}
      </Text>
    ),
    minimal: <Image systemName={statusSymbol} color={islandAccent} />,
    expandedLeading: <Image systemName={statusSymbol} size={20} color={islandAccent} />,
    expandedCenter: (
      <Text modifiers={[font({ textStyle: "headline", weight: "semibold", design: "rounded" }), lineLimit(1)]}>{props.lastCardLabel}</Text>
    ),
    expandedTrailing: (
      <Text modifiers={[font({ textStyle: "title2", weight: "bold", design: "rounded" }), monospacedDigit(), contentTransition("numericText")]}>
        {count}
      </Text>
    ),
    expandedBottom: (
      <Text modifiers={[font({ textStyle: "footnote", weight: "medium", design: "rounded" }), secondary, lineLimit(1)]}>
        {[props.statusLabel, place].filter(Boolean).join(" · ")}
      </Text>
    ),
  };
};

export const scanSessionLiveActivity = createLiveActivity<ScanSessionLiveActivityProps>(
  SCAN_SESSION_LIVE_ACTIVITY_NAME,
  scanSessionLayout,
);
