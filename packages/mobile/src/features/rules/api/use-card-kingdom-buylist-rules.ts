import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { DEFAULT_SCAN_RULE_FIELD_LABELS, type ScanRuleFieldLabels } from "@magic-vault/shared";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";

export function useCardKingdomBuylistRulesEnabled(): boolean {
  const orgId = useActiveOrgId();
  const billing = useQuery(billingQueryOptions(orgId));
  return billing.data?.featureFlags?.cardKingdomBuylistRules === true;
}

export function useScanRuleFieldLabels(): ScanRuleFieldLabels {
  const { t } = useTranslation();
  return useMemo(
    () => ({
      ...DEFAULT_SCAN_RULE_FIELD_LABELS,
      cardKingdomBuylist: t("rules.scanRuleFields.cardKingdomBuylist"),
      cardKingdomBuylistPrice: t("rules.scanRuleFields.cardKingdomBuylistPrice"),
      marketValueUsd: t("rules.scanRuleFields.marketValueUsd"),
      marketValueEur: t("rules.scanRuleFields.marketValueEur"),
      marketValueCardKingdom: t("rules.scanRuleFields.marketValueCardKingdom"),
      marketValueManapool: t("rules.scanRuleFields.marketValueManapool"),
      tcgplayerLowUsd: t("rules.scanRuleFields.tcgplayerLowUsd"),
      cardmarketLowEur: t("rules.scanRuleFields.cardmarketLowEur"),
      cardmarketAvg7Eur: t("rules.scanRuleFields.cardmarketAvg7Eur"),
      cardmarketAvg30Eur: t("rules.scanRuleFields.cardmarketAvg30Eur"),
      cardKingdomStock: t("rules.scanRuleFields.cardKingdomStock"),
    }),
    [t],
  );
}
