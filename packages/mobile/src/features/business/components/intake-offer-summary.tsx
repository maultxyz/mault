import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Surface } from "@/components/ui/surface";
import { useCompactCount } from "@/hooks/use-compact-count";
import { usePricing } from "@/hooks/use-pricing";
import { SPACING } from "@/lib/constants/theme";
import type { IntakeOfferSummaryProps } from "@/lib/interfaces/business";

export function IntakeOfferSummary({ lot, showsMoney, isLive }: IntakeOfferSummaryProps) {
  const { t } = useTranslation();
  const compactCount = useCompactCount();
  const { format, formatCompact } = usePricing();
  const usesOffers = lot.sourceType !== "opened";
  const isAccepted = lot.status === "accepted";
  const money = (value: number) => ({ value: formatCompact(value), exactValue: format(value) });
  const count = compactCount(lot.cardCount);
  const figures = [
    { key: "cards", label: t("business.intake.stats.cards"), value: count.value, exactValue: count.exactValue ?? count.value },
    ...(showsMoney && lot.marketTotal != null
      ? [{ key: "market", label: t("business.intake.stats.market"), ...money(lot.marketTotal) }]
      : []),
    ...(showsMoney && isAccepted && lot.paidTotal != null
      ? [
          {
            key: "paid",
            label: t(usesOffers ? "business.intake.stats.paid" : "business.intake.stats.cost"),
            ...money(lot.paidTotal),
          },
        ]
      : []),
    ...(showsMoney && usesOffers && !isAccepted && lot.cashOffer != null
      ? [{ key: "cash", label: t("business.intake.stats.cash"), ...money(lot.cashOffer) }]
      : []),
    ...(showsMoney && usesOffers && !isAccepted && lot.creditOffer != null
      ? [{ key: "credit", label: t("business.intake.stats.credit"), ...money(lot.creditOffer) }]
      : []),
  ];
  const heading = t(isLive && usesOffers ? "business.intake.liveOffer" : "business.intake.summary");
  return (
    <Surface style={{ paddingVertical: SPACING.md, gap: SPACING.sm }}>
      <AppText size="xs" weight="semibold" tone="secondary" accessibilityRole="header">
        {heading}
      </AppText>
      <View
        accessible
        accessibilityLabel={figures.map((figure) => `${figure.label}: ${figure.exactValue}`).join(", ")}
        accessibilityLiveRegion={isLive ? "polite" : "none"}
        style={{ flexDirection: "row", flexWrap: "wrap", columnGap: SPACING.lg, rowGap: SPACING.sm }}
      >
        {figures.map((figure) => (
          <View key={figure.key} style={{ minWidth: 64, gap: 2 }}>
            <AppText size="xs" tone="secondary" numberOfLines={1}>
              {figure.label}
            </AppText>
            <AppText size="lg" heading weight="bold" numberOfLines={1} style={{ fontVariant: ["tabular-nums"] }}>
              {figure.value}
            </AppText>
          </View>
        ))}
      </View>
    </Surface>
  );
}
