import { useId, useState } from "react";
import { Pressable, View } from "react-native";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";
import { AppText } from "@/components/ui/app-text";
import { DrawInReveal } from "@/components/ui/draw-in-reveal";
import { Icon } from "@/components/ui/icon";
import { RollingText } from "@/components/ui/rolling-text";
import { useTheme } from "@/hooks/use-theme";
import { HOME_HERO_SPARKLINE } from "@/lib/constants/home";
import { sparklinePaths } from "@magic-vault/shared";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import { PRESSED_OPACITY } from "@/lib/constants/ui";
import type { HomeHeroProps } from "@/lib/interfaces/home";

export function HomeHero({ label, value, change, changeCaption, stats, sparklineValues, onPress, accessibilityHint }: HomeHeroProps) {
  const sparklineFillId = useId();
  const colors = useTheme();
  const [panelWidth, setPanelWidth] = useState(0);
  const sparklineWidth = panelWidth > 0 ? panelWidth + SCREEN_GUTTER * 2 : 0;
  const sparkline = sparklinePaths(
    sparklineValues,
    sparklineWidth,
    HOME_HERO_SPARKLINE.lineHeight,
    HOME_HERO_SPARKLINE.top,
  );
  const changeIcon = change?.direction === "up" ? "arrowUp" : change?.direction === "down" ? "arrowDown" : null;
  const changeText = change ? `${change.change} · ${change.percent}` : null;
  const changeColor =
    change?.direction === "up"
      ? colors.successForeground
      : change?.direction === "down"
        ? colors.destructiveForeground
        : colors.foreground;
  const accessibilityLabel = [
    `${label}: ${value}`,
    changeText ? `${changeText} ${changeCaption}` : null,
    ...stats.map((stat) => `${stat.label}: ${stat.exactValue ?? stat.value}`),
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Pressable
      accessible
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      disabled={!onPress}
      onPress={onPress}
      onLayout={(event) => setPanelWidth(event.nativeEvent.layout.width)}
      style={({ pressed }) => ({
        gap: SPACING.lg,
        opacity: pressed ? PRESSED_OPACITY : 1,
      })}
    >
      <View style={{ gap: SPACING.xs }}>
        <AppText size="sm" tone="secondary">
          {label}
        </AppText>
        <RollingText
          value={value}
          size="display"
          maxWidth={panelWidth}
          heading
          weight="bold"
          style={{ fontVariant: ["proportional-nums"] }}
        />
        {changeText ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: SPACING.xs }}>
            {changeIcon ? <Icon name={changeIcon} size={14} color={changeColor} /> : null}
            <AppText size="xs" weight="semibold" style={{ color: changeColor }}>
              {changeText}
            </AppText>
            <AppText size="xs" tone="secondary">
              {changeCaption}
            </AppText>
          </View>
        ) : null}
      </View>

      {sparkline ? (
        <DrawInReveal width={sparklineWidth} coverColor={colors.background} style={{ marginHorizontal: -SCREEN_GUTTER }}>
          <Svg
            width={sparklineWidth}
            height={HOME_HERO_SPARKLINE.height}
          >
            <Defs>
              <LinearGradient id={sparklineFillId} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={HOME_HERO_SPARKLINE.height}>
                <Stop offset="0" stopColor={colors.primaryText} stopOpacity={HOME_HERO_SPARKLINE.fillOpacity} />
                <Stop offset="1" stopColor={colors.primaryText} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Path d={sparkline.area} fill={`url(#${sparklineFillId})`} />
            <Path
              d={sparkline.line}
              fill="none"
              stroke={colors.primaryText}
              strokeWidth={HOME_HERO_SPARKLINE.strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </DrawInReveal>
      ) : sparklineValues.length >= 2 && panelWidth === 0 ? (
        <View style={{ height: HOME_HERO_SPARKLINE.height }} />
      ) : null}

      <View style={{ flexDirection: "row", gap: SPACING.md }}>
        {stats.map((stat) => (
          <View
            key={stat.label}
            style={{
              flex: 1,
              minWidth: 0,
              gap: 2,
            }}
          >
            <AppText
              size="lg"
              heading
              weight="semibold"
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {stat.value}
            </AppText>
            <AppText size="2xs" tone="secondary" numberOfLines={1}>
              {stat.label}
            </AppText>
          </View>
        ))}
      </View>
    </Pressable>
  );
}
