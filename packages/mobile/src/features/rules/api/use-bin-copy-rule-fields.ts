import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { withBinCopyRuleFields, type FieldMeta } from "@magic-vault/shared";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";

export function useBinCopyRulesEnabled(): boolean {
  const orgId = useActiveOrgId();
  const billing = useQuery(billingQueryOptions(orgId));
  return billing.data?.featureFlags?.binCopyRules === true;
}

export function useWithBinCopyRuleFields(): (fieldDefinitions: FieldMeta[]) => FieldMeta[] {
  const { t } = useTranslation();
  const isEnabled = useBinCopyRulesEnabled();
  return useCallback(
    (fieldDefinitions: FieldMeta[]) =>
      isEnabled
        ? withBinCopyRuleFields(fieldDefinitions, {
            printing: t("rules.scanRuleFields.binPrintingCopies"),
            name: t("rules.scanRuleFields.binNameCopies"),
            field: (field) => t("rules.scanRuleFields.binFieldCopies", { field }),
            copies: t("rules.scanRuleFields.binCopies"),
            samePrinting: t("rules.scanRuleFields.binCopiesSamePrinting"),
            sameName: t("rules.scanRuleFields.binCopiesSameName"),
            sameField: (field) => t("rules.scanRuleFields.binCopiesSameField", { field }),
          })
        : fieldDefinitions,
    [isEnabled, t],
  );
}
