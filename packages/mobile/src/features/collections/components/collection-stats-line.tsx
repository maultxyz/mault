import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { PillButton } from "@/components/ui/pill-button";
import { SPACING } from "@/lib/constants/theme";
import type { CollectionStatsLineProps } from "@/lib/interfaces/collections";

export function CollectionStatsLine({ totalValue, uniqueCount, mostValuable, onSearchCard }: CollectionStatsLineProps) {
  const { t } = useTranslation();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: SPACING.sm }}>
      <AppText size="sm" tone="secondary" numberOfLines={1}>
        {[totalValue ? t("collection.stats.totalValue", { value: totalValue }) : null, t("collection.unique", { count: uniqueCount })]
          .filter(Boolean)
          .join(" · ")}
      </AppText>
      {mostValuable ? (
        <PillButton
          icon="trophy"
          label={t("collection.stats.mostValuable", { name: mostValuable.name, price: mostValuable.price })}
          accessibilityLabel={t("collection.stats.mostValuableA11y", { name: mostValuable.name, price: mostValuable.price })}
          onPress={() => onSearchCard(mostValuable.name)}
        />
      ) : null}
    </View>
  );
}
