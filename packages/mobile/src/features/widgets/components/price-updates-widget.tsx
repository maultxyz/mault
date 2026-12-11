import { AccessoryWidgetBackground, HStack, Image, Spacer, Text, VStack, ZStack } from "@expo/ui/swift-ui";
import {
  accessibilityElement,
  accessibilityHidden,
  accessibilityLabel,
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
import { EMPTY_PRICE_UPDATES_WIDGET_PROPS, PRICE_UPDATES_WIDGET_NAME } from "@/lib/constants/widgets";
import type { PriceUpdatesWidgetProps } from "@/lib/interfaces/widgets";

const priceUpdatesLayout = (props: PriceUpdatesWidgetProps, environment: WidgetEnvironment) => {
  "widget";
  const family = environment.widgetFamily;
  const isReady = props.status === "ready";
  const needsUpdates = isReady && props.count > 0;
  const symbol = needsUpdates ? "tag.fill" : "checkmark.seal.fill";
  const secondary = foregroundStyle({ type: "hierarchical", style: "secondary" });
  const clearBackground = containerBackground("clear", "widget");
  const detail = isReady ? props.summary : props.message;
  const accent = environment.colorScheme === "dark" ? "#ffb340" : "#a35200";

  if (family === "accessoryCircular") {
    return (
      <ZStack
        modifiers={[
          clearBackground,
          widgetURL(props.url),
          accessibilityElement("ignore"),
          accessibilityLabel(isReady ? props.countLabel : props.title),
        ]}
      >
        <AccessoryWidgetBackground />
        <VStack spacing={0}>
          <Image systemName={symbol} />
          {isReady ? (
            <Text modifiers={[font({ textStyle: "headline", weight: "bold" }), monospacedDigit()]}>{String(props.count)}</Text>
          ) : null}
        </VStack>
      </ZStack>
    );
  }

  if (family === "accessoryInline") {
    return <Text modifiers={[widgetURL(props.url)]}>{isReady ? props.countLabel : props.title}</Text>;
  }

  if (family === "accessoryRectangular") {
    return (
      <VStack
        alignment="leading"
        spacing={0}
        modifiers={[
          clearBackground,
          widgetURL(props.url),
          frame({ maxWidth: 10_000, maxHeight: 10_000, alignment: "leading" }),
          accessibilityElement("combine"),
        ]}
      >
        <HStack spacing={4}>
          <Image systemName={symbol} modifiers={[accessibilityHidden()]} />
          <Text modifiers={[font({ textStyle: "headline" }), lineLimit(1)]}>{props.title}</Text>
        </HStack>
        <Text modifiers={[font({ textStyle: "caption" }), lineLimit(1)]}>{isReady ? props.countLabel : props.message}</Text>
        {needsUpdates ? <Text modifiers={[font({ textStyle: "caption" }), secondary, lineLimit(1)]}>{props.summary}</Text> : null}
      </VStack>
    );
  }

  const isMedium = family === "systemMedium";
  return (
    <VStack
      alignment="leading"
      spacing={4}
      modifiers={[
        containerBackground(PlatformColor("systemBackground"), "widget"),
        widgetURL(props.url),
        frame({ maxWidth: 10_000, maxHeight: 10_000, alignment: "topLeading" }),
        accessibilityElement("combine"),
      ]}
    >
      <HStack spacing={6}>
        <Image
          systemName={symbol}
          size={12}
          color={needsUpdates ? accent : PlatformColor("secondaryLabel")}
          modifiers={[accessibilityHidden()]}
        />
        <Text modifiers={[font({ textStyle: "caption", weight: "semibold" }), lineLimit(1), minimumScaleFactor(0.8)]}>
          {props.title}
        </Text>
        <Spacer />
      </HStack>
      <Spacer />
      {isReady ? (
        <Text
          modifiers={[
            font({ textStyle: "largeTitle", weight: "bold" }),
            foregroundStyle({ type: "hierarchical", style: needsUpdates ? "primary" : "secondary" }),
            monospacedDigit(),
            lineLimit(1),
            minimumScaleFactor(0.6),
            accessibilityHidden(),
          ]}
        >
          {String(props.count)}
        </Text>
      ) : null}
      <Text modifiers={[font({ textStyle: "footnote" }), lineLimit(2)]}>{isReady ? props.countLabel : detail}</Text>
      {needsUpdates ? (
        <Text modifiers={[font({ textStyle: "caption" }), secondary, lineLimit(isMedium ? 2 : 1)]}>{props.summary}</Text>
      ) : null}
      {needsUpdates && isMedium ? (
        <Text modifiers={[font({ textStyle: "caption", weight: "semibold" }), foregroundStyle(accent), lineLimit(1)]}>
          {props.hint}
        </Text>
      ) : null}
    </VStack>
  );
};

export const priceUpdatesWidget = createWidget<PriceUpdatesWidgetProps>(
  PRICE_UPDATES_WIDGET_NAME,
  priceUpdatesLayout,
  EMPTY_PRICE_UPDATES_WIDGET_PROPS,
);
