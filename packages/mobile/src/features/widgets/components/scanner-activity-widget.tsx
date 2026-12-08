import { HStack, Image, Spacer, Text, VStack } from "@expo/ui/swift-ui";
import {
  accessibilityElement,
  accessibilityHidden,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  minimumScaleFactor,
  monospacedDigit,
  widgetURL,
} from "@expo/ui/swift-ui/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";
import { PlatformColor } from "react-native";
import { EMPTY_SCANNER_ACTIVITY_WIDGET_PROPS, SCANNER_ACTIVITY_WIDGET_NAME } from "@/lib/constants/widgets";
import type { ScannerActivityWidgetProps } from "@/lib/interfaces/widgets";

const scannerActivityLayout = (props: ScannerActivityWidgetProps, environment: WidgetEnvironment) => {
  "widget";
  const family = environment.widgetFamily;
  const isReady = props.status === "ready";
  const isScanning = isReady && props.activityState === "scanning";
  const statusSymbol = isScanning ? "dot.radiowaves.left.and.right" : props.activityState === "unknown" ? "questionmark.circle" : "pause.circle";
  const secondary = foregroundStyle({ type: "hierarchical", style: "secondary" });
  const clearBackground = containerBackground("clear", "widget");
  const progress = props.activeScannerProgress ?? [];
  const alertColor = environment.colorScheme === "dark" ? "#fbbf24" : "#b45309";

  if (family === "accessoryInline") {
    return (
      <Text modifiers={[widgetURL(props.url)]}>
        {isReady ? (isScanning && props.activeScanners[0] ? props.activeScanners[0] : props.headline) : props.title}
      </Text>
    );
  }

  if (family === "accessoryRectangular") {
    return (
      <VStack alignment="leading" spacing={0} modifiers={[
          clearBackground,
          widgetURL(props.url),
          frame({ maxWidth: 10_000, maxHeight: 10_000, alignment: "leading" }),
          accessibilityElement("combine"),
        ]}
      >
        <HStack spacing={4}>
          <Image systemName={statusSymbol} modifiers={[accessibilityHidden()]} />
          <Text modifiers={[font({ textStyle: "headline" }), lineLimit(1)]}>{isReady ? props.headline : props.title}</Text>
        </HStack>
        {isReady ? (
          <Text modifiers={[font({ textStyle: "caption" }), lineLimit(1)]}>
            {isScanning ? (props.activeScanners[0] ?? "") : props.scansToday}
          </Text>
        ) : null}
        <Text modifiers={[font({ textStyle: "caption" }), secondary, lineLimit(isReady ? 1 : 2)]}>
          {isReady
            ? props.alert || (isScanning ? progress[0] || props.scansToday : props.lastScan || props.updated)
            : props.message}
        </Text>
      </VStack>
    );
  }

  const background = containerBackground(PlatformColor("systemBackground"), "widget");
  const isMedium = family === "systemMedium" || family === "systemLarge" || family === "systemExtraLarge";
  const fill = frame({ maxWidth: 10_000, maxHeight: 10_000, alignment: "topLeading" });
  const scanningColor = environment.colorScheme === "dark" ? "#4ade80" : "#15803d";

  const header = (
    <HStack spacing={6}>
      <Image
        systemName={statusSymbol}
        size={12}
        color={isScanning ? scanningColor : PlatformColor("secondaryLabel")}
        modifiers={[accessibilityHidden()]}
      />
      <Text modifiers={[font({ textStyle: "caption", weight: "semibold" }), lineLimit(1), minimumScaleFactor(0.8)]}>{props.title}</Text>
      <Spacer />
    </HStack>
  );

  if (!isReady) {
    return (
      <VStack alignment="leading" spacing={8} modifiers={[background, widgetURL(props.url), fill, accessibilityElement("combine")]}>
        {header}
        <Spacer />
        <Text modifiers={[font({ textStyle: "footnote" }), secondary, lineLimit(3)]}>{props.message}</Text>
      </VStack>
    );
  }

  const alert = props.alert ? (
    <HStack spacing={4} alignment="firstTextBaseline">
      <Image systemName="exclamationmark.triangle.fill" size={11} color={alertColor} modifiers={[accessibilityHidden()]} />
      <Text modifiers={[font({ textStyle: "caption", weight: "semibold" }), foregroundStyle(alertColor), lineLimit(isMedium ? 2 : 1)]}>
        {props.alert}
      </Text>
    </HStack>
  ) : null;

  const status = (
    <VStack alignment="leading" spacing={2}>
      <Text modifiers={[font({ textStyle: "headline" }), minimumScaleFactor(0.7), lineLimit(1)]}>{props.headline}</Text>
      {isScanning && props.activeScanners[0] ? (
        <Text modifiers={[font({ textStyle: "footnote" }), lineLimit(1)]}>{props.activeScanners[0]}</Text>
      ) : null}
      {isScanning && progress[0] ? (
        <Text modifiers={[font({ textStyle: "caption", weight: "semibold" }), secondary, monospacedDigit(), lineLimit(1), minimumScaleFactor(0.7)]}>
          {progress[0]}
        </Text>
      ) : null}
      {!isScanning && props.message ? (
        <Text modifiers={[font({ textStyle: "footnote" }), secondary, lineLimit(2)]}>{props.message}</Text>
      ) : null}
    </VStack>
  );

  if (!isMedium) {
    const showsMoreScanners = isScanning && !!props.moreScannersAfterFirst && !props.alert;
    return (
      <VStack alignment="leading" spacing={2} modifiers={[background, widgetURL(props.url), fill, accessibilityElement("combine")]}>
        {header}
        <Spacer />
        {status}
        {alert}
        {showsMoreScanners ? (
          <Text modifiers={[font({ textStyle: "caption" }), secondary, lineLimit(1)]}>{props.moreScannersAfterFirst}</Text>
        ) : (
          <Text modifiers={[font({ textStyle: "caption" }), secondary, monospacedDigit(), lineLimit(1)]}>{props.scansToday}</Text>
        )}
        {!isScanning && !props.message && props.lastScan ? (
          <Text modifiers={[font({ textStyle: "caption" }), secondary, lineLimit(1)]}>{props.lastScan}</Text>
        ) : null}
        {!props.alert ? <Text modifiers={[font({ textStyle: "caption2" }), secondary, lineLimit(1)]}>{props.updated}</Text> : null}
      </VStack>
    );
  }

  return (
    <VStack alignment="leading" spacing={8} modifiers={[background, widgetURL(props.url), fill, accessibilityElement("combine")]}>
      {header}
      <HStack spacing={12} alignment="top" modifiers={[fill]}>
        <VStack alignment="leading" spacing={2} modifiers={[fill]}>
          {status}
          {isScanning && props.activeScanners[1] ? (
            <Text modifiers={[font({ textStyle: "footnote" }), secondary, lineLimit(1)]}>{props.activeScanners[1]}</Text>
          ) : null}
          {isScanning && props.activeScanners[2] ? (
            <Text modifiers={[font({ textStyle: "footnote" }), secondary, lineLimit(1)]}>{props.activeScanners[2]}</Text>
          ) : null}
          {isScanning && props.moreScannersAfterList ? (
            <Text modifiers={[font({ textStyle: "caption" }), secondary, lineLimit(1)]}>{props.moreScannersAfterList}</Text>
          ) : null}
        </VStack>
        <VStack alignment="leading" spacing={2} modifiers={[fill]}>
          <Text modifiers={[font({ textStyle: "subheadline", weight: "semibold" }), monospacedDigit(), lineLimit(1), minimumScaleFactor(0.7)]}>
            {props.scansToday}
          </Text>
          {props.lastScan ? (
            <Text modifiers={[font({ textStyle: "caption" }), secondary, lineLimit(2)]}>{props.lastScan}</Text>
          ) : null}
          {alert}
          <Spacer />
          <Text modifiers={[font({ textStyle: "caption2" }), secondary, lineLimit(1)]}>{props.updated}</Text>
        </VStack>
      </HStack>
    </VStack>
  );
};

export const scannerActivityWidget = createWidget<ScannerActivityWidgetProps>(
  SCANNER_ACTIVITY_WIDGET_NAME,
  scannerActivityLayout,
  EMPTY_SCANNER_ACTIVITY_WIDGET_PROPS,
);
