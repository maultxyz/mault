import { MISSING_PRICE_TEXT } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Surface } from "@/components/ui/surface";
import { usePricing } from "@/hooks/use-pricing";
import { SPACING } from "@/lib/constants/theme";
import type { SessionStatsProps } from "@/lib/interfaces/scanner";

export function SessionStats({ recap, onOpenSummary }: SessionStatsProps) {
  const { t } = useTranslation();
  const pricing = usePricing();
  const { stats } = recap;
  const figures = [
    {
      label: t("scan.stats.value"),
      value: stats?.hasPricing ? pricing.formatCompact(stats.totalValue) : MISSING_PRICE_TEXT,
      exactValue: stats?.hasPricing ? pricing.format(stats.totalValue) : MISSING_PRICE_TEXT,
    },
    {
      label: t("scan.stats.pace"),
      value: recap.cardsPerHour != null ? String(recap.cardsPerHour) : MISSING_PRICE_TEXT,
    },
    { label: t("scan.stats.unique"), value: String(stats?.uniqueCount ?? 0) },
    { label: t("scan.stats.unmatched"), value: String(recap.unmatchedCount) },
  ];
  const figureRows = [figures.slice(0, 2), figures.slice(2)];
  return (
    <View style={{ gap: SPACING.md, paddingBottom: SPACING.md }}>
      <Surface style={{ gap: SPACING.md }}>
        {figureRows.map((row) => (
          <View key={row[0].label} style={{ flexDirection: "row", gap: SPACING.md }}>
            {row.map((figure) => (
              <View
                key={figure.label}
                accessible
                accessibilityLabel={`${figure.label}: ${figure.exactValue ?? figure.value}`}
                style={{ flex: 1, gap: 2 }}
              >
                <AppText size="xs" tone="secondary" numberOfLines={1}>
                  {figure.label}
                </AppText>
                <AppText size="xl" heading weight="semibold" numberOfLines={1}>
                  {figure.value}
                </AppText>
              </View>
            ))}
          </View>
        ))}
      </Surface>
      {recap.topCards.length > 0 ? (
        <Surface style={{ gap: SPACING.xs }}>
          <AppText size="sm" tone="secondary" accessibilityRole="header">
            {t("scan.stats.topCards")}
          </AppText>
          {recap.topCards.map(({ scanIndex, card, price }) => (
            <View
              key={scanIndex}
              accessible
              style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: SPACING.md }}
            >
              <AppText numberOfLines={1} style={{ flex: 1 }}>
                {card.name}
              </AppText>
              <AppText weight="semibold" style={{ fontVariant: ["tabular-nums"] }}>
                {pricing.format(price)}
              </AppText>
            </View>
          ))}
        </Surface>
      ) : null}
      {onOpenSummary ? (
        <Button variant="secondary" icon="sparkles" label={t("scan.stats.openSummary")} onPress={onOpenSummary} />
      ) : null}
    </View>
  );
}
