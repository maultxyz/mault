import { formatPriceInCurrency, MISSING_PRICE_TEXT } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { SectionHeader } from "@/components/ui/section-header";
import { SPACING } from "@/lib/constants/theme";
import type { BusinessRecentSalesProps } from "@/lib/interfaces/business";

export function BusinessRecentSales({ sales, onOpenSales }: BusinessRecentSalesProps) {
  const { t, i18n } = useTranslation();
  return (
    <View style={{ gap: SPACING.sm }}>
      <SectionHeader title={t("business.overview.recentSales.title")} />
      <ListGroup>
        {sales.map((sale) => (
          <ListRow
            key={sale.guid}
            title={sale.cardName}
            subtitle={[
              sale.setCode?.toUpperCase(),
              sale.collectorNumber ? `#${sale.collectorNumber}` : null,
              sale.condition,
              sale.isFoil ? t("business.picks.walk.foil") : null,
              sale.salesChannel ? t(`business.salesChannels.names.${sale.salesChannel}`) : null,
              new Date(sale.soldAt).toLocaleDateString(i18n.language, { month: "short", day: "numeric" }),
            ]
              .filter(Boolean)
              .join(" · ")}
            value={sale.salePrice != null ? formatPriceInCurrency(sale.salePrice, sale.currency) : MISSING_PRICE_TEXT}
            valueAccessibilityLabel={sale.salePrice != null ? undefined : t("trade.noPrice")}
          />
        ))}
        <ListRow
          icon="stats"
          title={t("business.overview.recentSales.all")}
          subtitle={sales.length > 0 ? undefined : t("business.overview.recentSales.empty")}
          onPress={onOpenSales}
        />
      </ListGroup>
    </View>
  );
}
