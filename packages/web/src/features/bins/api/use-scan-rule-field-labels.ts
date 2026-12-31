import type { ScanRuleFieldLabels } from "@magic-vault/shared";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

export function useScanRuleFieldLabels(): ScanRuleFieldLabels {
  const { t } = useTranslation("bins");
  return useMemo(
    () => ({
      foil: t("scanRuleFields.foil"),
      foilType: t("scanRuleFields.foilType"),
      matchPercent: t("scanRuleFields.matchPercent"),
      marketValueUsd: t("scanRuleFields.marketValueUsd"),
      marketValueEur: t("scanRuleFields.marketValueEur"),
      marketValueCardKingdom: t("scanRuleFields.marketValueCardKingdom"),
      marketValueManapool: t("scanRuleFields.marketValueManapool"),
      tcgplayerLowUsd: t("scanRuleFields.tcgplayerLowUsd"),
      cardmarketLowEur: t("scanRuleFields.cardmarketLowEur"),
      cardmarketAvg7Eur: t("scanRuleFields.cardmarketAvg7Eur"),
      cardmarketAvg30Eur: t("scanRuleFields.cardmarketAvg30Eur"),
      cardKingdomStock: t("scanRuleFields.cardKingdomStock"),
      cardKingdomBuylist: t("scanRuleFields.cardKingdomBuylist"),
      cardKingdomBuylistPrice: t("scanRuleFields.cardKingdomBuylistPrice"),
      collectorNumber: t("scanRuleFields.collectorNumber"),
      foilOption: t("scanRuleFields.foilOption"),
      nonFoilOption: t("scanRuleFields.nonFoilOption"),
      game: t("scanRuleFields.game"),
      stamp: t("scanRuleFields.stamp"),
    }),
    [t],
  );
}
