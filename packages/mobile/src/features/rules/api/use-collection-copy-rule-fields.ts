import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { withCollectionCopyRuleFields, type FieldMeta } from "@magic-vault/shared";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";

export function useCollectionCopyRulesEnabled(): boolean {
  const orgId = useActiveOrgId();
  const billing = useQuery(billingQueryOptions(orgId));
  return billing.data?.featureFlags?.collectionCopyRules === true;
}

export function useWithCollectionCopyRuleFields(): (fieldDefinitions: FieldMeta[]) => FieldMeta[] {
  const { t } = useTranslation();
  const isEnabled = useCollectionCopyRulesEnabled();
  return useCallback(
    (fieldDefinitions: FieldMeta[]) =>
      isEnabled
        ? withCollectionCopyRuleFields(fieldDefinitions, {
            collectionPrintingCopies: t("rules.scanRuleFields.collectionPrintingCopies"),
            collectionNameCopies: t("rules.scanRuleFields.collectionNameCopies"),
          })
        : fieldDefinitions,
    [isEnabled, t],
  );
}
