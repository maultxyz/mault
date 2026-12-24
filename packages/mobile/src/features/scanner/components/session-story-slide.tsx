import { WRAPPED_RARITY_ROWS_MAX, wrappedPace, type WrappedStorySlide } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { usePricing } from "@/hooks/use-pricing";
import { useTheme } from "@/hooks/use-theme";
import { SESSION_STORY_BAR_HEIGHT, SESSION_STORY_SLIDE_ICONS, SESSION_STORY_SWATCH_SIZE } from "@/lib/constants/scanner";
import { RADIUS, SPACING } from "@/lib/constants/theme";
import type { SessionStorySlideProps, SessionStorySlideText } from "@/lib/interfaces/scanner";

export function SessionStorySlide({ slide, collectionName }: SessionStorySlideProps) {
  const { t } = useTranslation();
  const pricing = usePricing();
  const colors = useTheme();
  const textOf = (current: WrappedStorySlide): SessionStorySlideText => {
    switch (current.type) {
      case "intro":
        return {
          eyebrow: t("scan.wrapped.intro.eyebrow"),
          title: t("scan.wrapped.intro.title", { collectionName }),
          detail: t("scan.wrapped.intro.subtitle"),
        };
      case "total":
        return { title: String(current.count), detail: t("scan.wrapped.total.title") };
      case "unique":
        return {
          eyebrow: t("scan.wrapped.unique.title"),
          title: String(current.uniqueCount),
          detail: t("scan.wrapped.unique.subtitle", {
            percent: current.totalCount > 0 ? Math.round((current.uniqueCount / current.totalCount) * 100) : 0,
          }),
        };
      case "set":
        return {
          eyebrow: t("scan.wrapped.set.eyebrow"),
          title: current.name,
          detail: t("scan.wrapped.set.subtitle", { count: current.count }),
        };
      case "rarity":
        return { eyebrow: t("scan.wrapped.rarity.eyebrow") };
      case "color":
        return {
          eyebrow: t("scan.wrapped.color.eyebrow"),
          title: current.label,
          detail: t("scan.wrapped.color.subtitle", { count: current.count, total: current.total }),
        };
      case "mvp":
        return { eyebrow: t("scan.wrapped.mvp.eyebrow"), title: current.name, detail: pricing.format(current.price) };
      case "value":
        return {
          eyebrow: t("scan.wrapped.value.eyebrow"),
          title: pricing.format(current.totalValue),
          detail: `${t("scan.wrapped.value.avgLabel")} ${pricing.format(current.avgValue)}`,
        };
      case "speed":
        return {
          eyebrow: t("scan.wrapped.speed.eyebrow"),
          title:
            current.cardsPerHour != null
              ? `${current.cardsPerHour} ${t("scan.wrapped.speed.unit")}`
              : t("scan.wrapped.speed.unknown"),
          detail: current.cardsPerHour != null ? t(`scan.wrapped.speed.${wrappedPace(current.cardsPerHour)}`) : undefined,
        };
    }
  };
  const { eyebrow, title, detail } = textOf(slide);
  const textStyle = { color: colors.onCamera, textAlign: "center" } as const;

  return (
    <View style={{ alignItems: "center", gap: SPACING.md }}>
      <View style={{ padding: SPACING.md, borderRadius: RADIUS.md, backgroundColor: colors.onBrandSurface }}>
        <Icon name={SESSION_STORY_SLIDE_ICONS[slide.type]} size={28} color={colors.onCamera} />
      </View>
      {eyebrow ? (
        <AppText size="sm" weight="semibold" style={textStyle}>
          {eyebrow}
        </AppText>
      ) : null}
      {slide.type === "color" ? (
        <View
          style={{
            width: SESSION_STORY_SWATCH_SIZE,
            height: SESSION_STORY_SWATCH_SIZE,
            borderRadius: SESSION_STORY_SWATCH_SIZE / 2,
            borderWidth: 2,
            borderColor: colors.onCamera,
            backgroundColor: slide.bg,
          }}
        />
      ) : null}
      {title ? (
        <AppText size="2xl" heading weight="bold" style={textStyle}>
          {title}
        </AppText>
      ) : null}
      {detail ? <AppText style={textStyle}>{detail}</AppText> : null}
      {slide.type === "rarity" ? (
        <View style={{ alignSelf: "stretch", gap: SPACING.sm }}>
          {slide.rarities.slice(0, WRAPPED_RARITY_ROWS_MAX).map((rarity) => (
            <View key={rarity.key} accessible style={{ gap: SPACING.xs }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: SPACING.md }}>
                <AppText size="sm" weight="medium" style={{ color: colors.onCamera }}>
                  {rarity.label}
                </AppText>
                <AppText size="sm" style={{ color: colors.onCamera, fontVariant: ["tabular-nums"] }}>
                  {rarity.count}
                </AppText>
              </View>
              <View
                style={{
                  height: SESSION_STORY_BAR_HEIGHT,
                  borderRadius: RADIUS.full,
                  overflow: "hidden",
                  backgroundColor: colors.onBrandSurface,
                }}
              >
                <View
                  style={{
                    height: "100%",
                    width: `${slide.total > 0 ? (rarity.count / slide.total) * 100 : 0}%`,
                    borderRadius: RADIUS.full,
                    backgroundColor: rarity.bg,
                  }}
                />
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
