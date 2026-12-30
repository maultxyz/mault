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
