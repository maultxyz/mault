import { WRAPPED_RARITY_ROWS_MAX, wrappedPace, wrappedSlideCountTarget } from "@magic-vault/shared";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  ZoomIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useSessionRecapCount } from "@/features/scanner/api/use-session-recap-count";
import { useLayoutMotion } from "@/hooks/use-layout-motion";
import { usePricing } from "@/hooks/use-pricing";
import { useTheme } from "@/hooks/use-theme";
import {
  SESSION_RECAP_BAR_FILL_MS,
  SESSION_RECAP_DISPLAY_FONT_SIZE,
  SESSION_RECAP_ICON_SIZE,
  SESSION_RECAP_STAGGER_MS,
  SESSION_RECAP_TEXT_SHADOW,
  SESSION_RECAP_TITLE_FONT_SIZE,
  SESSION_STORY_BAR_HEIGHT,
  SESSION_STORY_SLIDE_ICONS,
  SESSION_STORY_SWATCH_SIZE,
} from "@/lib/constants/scanner";
import { RADIUS, SPACING } from "@/lib/constants/theme";
import type { SessionRecapBarProps, SessionRecapHero, SessionRecapSlideProps } from "@/lib/interfaces/scanner";

function SessionRecapBar({ fraction, color }: SessionRecapBarProps) {
  const colors = useTheme();
  const reduceMotion = useReducedMotion();
  const filled = useSharedValue(reduceMotion ? fraction : 0);
  useEffect(() => {
    filled.value = reduceMotion
      ? fraction
      : withDelay(
          SESSION_RECAP_STAGGER_MS * 2,
          withTiming(fraction, { duration: SESSION_RECAP_BAR_FILL_MS, easing: Easing.out(Easing.cubic) }),
        );
  }, [filled, fraction, reduceMotion]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${filled.value * 100}%` }));
  return (
    <View
      style={{
        height: SESSION_STORY_BAR_HEIGHT,
        borderRadius: RADIUS.full,
        overflow: "hidden",
        backgroundColor: colors.onBrandSurface,
      }}
    >
      <Animated.View style={[{ height: "100%", borderRadius: RADIUS.full, backgroundColor: color }, fillStyle]} />
    </View>
  );
}

export function SessionRecapSlide({ slide, collectionName }: SessionRecapSlideProps) {
  const { t } = useTranslation();
  const pricing = usePricing();
  const colors = useTheme();
  const whenMotionAllowed = useLayoutMotion();
  const counted = useSessionRecapCount(wrappedSlideCountTarget(slide));
  const textStyle = { color: colors.onCamera, textAlign: "center", ...SESSION_RECAP_TEXT_SHADOW } as const;
  const displayStyle = {
    ...textStyle,
    fontSize: SESSION_RECAP_DISPLAY_FONT_SIZE,
    lineHeight: Math.round(SESSION_RECAP_DISPLAY_FONT_SIZE * 1.05),
    letterSpacing: -2,
  } as const;
  const titleStyle = {
    ...textStyle,
    fontSize: SESSION_RECAP_TITLE_FONT_SIZE,
    lineHeight: Math.round(SESSION_RECAP_TITLE_FONT_SIZE * 1.1),
    letterSpacing: -1,
  } as const;
  const rise = (step: number) =>
    whenMotionAllowed(FadeInDown.delay(step * SESSION_RECAP_STAGGER_MS).springify().mass(0.8).stiffness(200).damping(20));

  const hero = ((): SessionRecapHero => {
    switch (slide.type) {
      case "intro":
        return { text: t("scan.wrapped.intro.title", { collectionName }), isNumber: false, caption: t("scan.wrapped.intro.subtitle") };
      case "total":
        return { text: String(Math.round(counted)), finalText: String(slide.count), isNumber: true, caption: t("scan.wrapped.total.title") };
      case "unique":
        return {
          text: String(Math.round(counted)),
          finalText: String(slide.uniqueCount),
          isNumber: true,
          caption: t("scan.wrapped.unique.title"),
          detail: t("scan.wrapped.unique.subtitle", {
            percent: slide.totalCount > 0 ? Math.round((slide.uniqueCount / slide.totalCount) * 100) : 0,
          }),
        };
      case "set":
        return {
          text: slide.name,
          isNumber: false,
          caption: t("scan.wrapped.set.eyebrow"),
          detail: t("scan.wrapped.set.subtitle", { count: slide.count }),
        };
      case "rarity":
        return { text: t("scan.wrapped.rarity.eyebrow"), isNumber: false };
      case "color":
        return {
          text: slide.label,
          isNumber: false,
          caption: t("scan.wrapped.color.eyebrow"),
          detail: t("scan.wrapped.color.subtitle", { count: slide.count, total: slide.total }),
        };
      case "mvp":
        return { text: slide.name, isNumber: false, caption: t("scan.wrapped.mvp.eyebrow"), price: pricing.format(slide.price) };
      case "value":
        return {
          text: pricing.format(counted),
          finalText: pricing.format(slide.totalValue),
          isNumber: false,
          caption: t("scan.wrapped.value.eyebrow"),
          detail: `${t("scan.wrapped.value.avgLabel")} ${pricing.format(slide.avgValue)}`,
        };
      case "speed":
        return slide.cardsPerHour != null
          ? {
              text: String(Math.round(counted)),
              finalText: String(slide.cardsPerHour),
              isNumber: true,
              caption: t("scan.wrapped.speed.unit"),
              detail: t(`scan.wrapped.speed.${wrappedPace(slide.cardsPerHour)}`),
            }
          : { text: t("scan.wrapped.speed.unknown"), isNumber: false, caption: t("scan.wrapped.speed.eyebrow") };
    }
  })();

  return (
    <View style={{ alignItems: "center", gap: SPACING.lg, paddingHorizontal: SPACING.xl }}>
      <Animated.View
        entering={whenMotionAllowed(ZoomIn.springify().mass(0.6).stiffness(260).damping(14))}
        style={{
          width: SESSION_RECAP_ICON_SIZE,
          height: SESSION_RECAP_ICON_SIZE,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: RADIUS.lg,
          backgroundColor: slide.type === "color" ? slide.bg : colors.onBrandSurface,
        }}
      >
        {slide.type === "color" ? (
          <View
            style={{
              width: SESSION_STORY_SWATCH_SIZE,
              height: SESSION_STORY_SWATCH_SIZE,
              borderRadius: SESSION_STORY_SWATCH_SIZE / 2,
              borderWidth: 2,
              borderColor: colors.onCamera,
            }}
          />
        ) : (
          <Icon name={SESSION_STORY_SLIDE_ICONS[slide.type]} size={30} color={colors.onCamera} />
        )}
      </Animated.View>
      <Animated.View entering={rise(1)} style={{ alignSelf: "stretch" }}>
        <AppText
          heading
          weight="bold"
          accessibilityRole="header"
          accessibilityLabel={hero.finalText ?? hero.text}
          style={hero.isNumber ? displayStyle : titleStyle}
        >
          {hero.text}
        </AppText>
      </Animated.View>
      {hero.caption ? (
        <Animated.View entering={rise(2)}>
          <AppText size="xl" weight="semibold" style={textStyle}>
            {hero.caption}
          </AppText>
        </Animated.View>
      ) : null}
      {hero.price ? (
        <Animated.View entering={rise(3)}>
          <AppText size="3xl" heading weight="bold" style={textStyle}>
            {hero.price}
          </AppText>
        </Animated.View>
      ) : null}
      {hero.detail ? (
        <Animated.View entering={rise(3)}>
          <AppText size="base" weight="medium" style={[textStyle, { opacity: 0.9 }]}>
            {hero.detail}
          </AppText>
        </Animated.View>
      ) : null}
      {slide.type === "rarity" ? (
        <Animated.View entering={rise(2)} style={{ alignSelf: "stretch", gap: SPACING.md }}>
          {slide.rarities.slice(0, WRAPPED_RARITY_ROWS_MAX).map((rarity) => (
            <View
              key={rarity.key}
              accessible
              accessibilityLabel={`${rarity.label}: ${rarity.count}`}
              style={{ gap: SPACING.xs }}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: SPACING.md }}>
                <AppText size="base" weight="semibold" style={{ color: colors.onCamera, ...SESSION_RECAP_TEXT_SHADOW }}>
                  {rarity.label}
                </AppText>
                <AppText size="base" weight="semibold" style={{ color: colors.onCamera, ...SESSION_RECAP_TEXT_SHADOW }}>
                  {rarity.count}
                </AppText>
              </View>
              <SessionRecapBar fraction={slide.total > 0 ? rarity.count / slide.total : 0} color={rarity.bg} />
            </View>
          ))}
        </Animated.View>
      ) : null}
    </View>
  );
}
