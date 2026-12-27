import { useId, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import { HOME_HERO_SPARKLINE } from "@/lib/constants/home";
import { sparklinePaths } from "@magic-vault/shared";
import { RADIUS, SPACING, SURFACE_RADIUS } from "@/lib/constants/theme";
import type { HomeHeroProps } from "@/lib/interfaces/home";

export function HomeHero({ label, value, change, changeCaption, stats, sparklineValues, onPress, accessibilityHint }: HomeHeroProps) {
  const sparklineFillId = useId();
  const panelFillId = useId();
  const colors = useTheme();
  const [panelWidth, setPanelWidth] = useState(0);
  const sparkline = sparklinePaths(
    sparklineValues,
    panelWidth,
    HOME_HERO_SPARKLINE.lineHeight,
    HOME_HERO_SPARKLINE.top,
  );
  const changeIcon = change?.direction === "up" ? "arrowUp" : change?.direction === "down" ? "arrowDown" : null;
  const changeText = change ? `${change.change} · ${change.percent}` : null;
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
        borderRadius: SURFACE_RADIUS,
        borderCurve: "continuous",
        overflow: "hidden",
        padding: SPACING.lg,
        gap: SPACING.md,
        backgroundColor: colors.heroFrom,
        transform: [{ scale: pressed ? 0.99 : 1 }],
      })}
    >
      <Svg pointerEvents="none" width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={panelFillId} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colors.heroFrom} />
            <Stop offset="1" stopColor={colors.heroTo} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${panelFillId})`} />
      </Svg>
      <View style={{ gap: SPACING.xs }}>
        <AppText size="sm" style={{ color: colors.onHeroSecondary }}>
          {label}
        </AppText>
        <AppText
          size="3xl"
          heading
          weight="bold"
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{ fontVariant: ["proportional-nums"], color: colors.onStatusStrong }}
        >
          {value}
        </AppText>
        {changeText ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: SPACING.xs }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: SPACING.xs,
                paddingHorizontal: SPACING.sm,
                paddingVertical: 2,
                borderRadius: RADIUS.full,
                backgroundColor: colors.heroPill,
              }}
            >
              {changeIcon ? <Icon name={changeIcon} size={14} color={colors.onStatusStrong} /> : null}
              <AppText size="xs" weight="semibold" style={{ color: colors.onStatusStrong }}>
                {changeText}
              </AppText>
            </View>
            <AppText size="xs" style={{ color: colors.onHeroSecondary }}>
              {changeCaption}
            </AppText>
          </View>
        ) : null}
      </View>

      {sparkline ? (
        <Svg
          pointerEvents="none"
          style={{ marginHorizontal: -SPACING.lg }}
          width={panelWidth}
          height={HOME_HERO_SPARKLINE.height}
        >
          <Defs>
            <LinearGradient id={sparklineFillId} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={0} y2={HOME_HERO_SPARKLINE.height}>
              <Stop offset="0" stopColor={colors.onStatusStrong} stopOpacity={HOME_HERO_SPARKLINE.fillOpacity} />
              <Stop offset="1" stopColor={colors.onStatusStrong} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={sparkline.area} fill={`url(#${sparklineFillId})`} />
          <Path
            d={sparkline.line}
            fill="none"
            stroke={colors.onStatusStrong}
            strokeWidth={HOME_HERO_SPARKLINE.strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      ) : null}

      <View style={{ flexDirection: "row" }}>
        {stats.map((stat, index) => (
          <View
            key={stat.label}
            style={{
              flex: 1,
              minWidth: 0,
              gap: 2,
              paddingLeft: index === 0 ? 0 : SPACING.md,
              borderLeftWidth: index === 0 ? 0 : 1,
              borderLeftColor: colors.heroDivider,
            }}
          >
            <AppText
              size="xl"
              heading
              weight="bold"
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{ color: colors.onStatusStrong }}
            >
              {stat.value}
            </AppText>
            <AppText size="2xs" style={{ color: colors.onHeroSecondary }} numberOfLines={1}>
              {stat.label}
            </AppText>
          </View>
        ))}
      </View>
    </Pressable>
  );
}
