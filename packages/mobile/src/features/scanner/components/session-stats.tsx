import { MISSING_PRICE_TEXT } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { StatGroup } from "@/components/ui/stat-group";
import { StatTile } from "@/components/ui/stat-tile";
import { Surface } from "@/components/ui/surface";
import { usePricing } from "@/hooks/use-pricing";
import { SPACING } from "@/lib/constants/theme";
import type { SessionStatsProps } from "@/lib/interfaces/scanner";

export function SessionStats({ recap, onOpenSummary }: SessionStatsProps) {
  const { t } = useTranslation();
  const pricing = usePricing();
  const { stats } = recap;
  return (
    <View style={{ gap: SPACING.md, paddingBottom: SPACING.md }}>
      <StatGroup>
        <StatTile
          tone="value"
          label={t("scan.stats.value")}
          value={stats?.hasPricing ? pricing.formatCompact(stats.totalValue) : MISSING_PRICE_TEXT}
          exactValue={stats?.hasPricing ? pricing.format(stats.totalValue) : undefined}
        />
        <StatTile
          tone="activity"
          label={t("scan.stats.pace")}
          value={recap.cardsPerHour != null ? String(recap.cardsPerHour) : MISSING_PRICE_TEXT}
        />
        <StatTile tone="cards" label={t("scan.stats.unique")} value={String(stats?.uniqueCount ?? 0)} />
        <StatTile tone={recap.unmatchedCount > 0 ? "attention" : undefined} label={t("scan.stats.unmatched")} value={String(recap.unmatchedCount)} />
      </StatGroup>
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
