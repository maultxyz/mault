import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { withCollectionCopyRuleFields, withSetCompletionRuleFields, type FieldMeta } from "@magic-vault/shared";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useSetCompletionEnabled } from "@/features/set-completion/api/set-completion";
import { useActiveOrgId } from "@/hooks/use-org";

export function useCollectionCopyRulesEnabled(): boolean {
  const orgId = useActiveOrgId();
  const billing = useQuery(billingQueryOptions(orgId));
  return billing.data?.featureFlags?.collectionCopyRules === true;
}

export function useCollectionCopyCountsEnabled(): boolean {
  const offersCopyFields = useCollectionCopyRulesEnabled();
  const offersMissingFromSet = useSetCompletionEnabled();
  return offersCopyFields || offersMissingFromSet;
}

export function useWithCollectionCopyRuleFields(
  gameKey: string | null | undefined,
): (fieldDefinitions: FieldMeta[]) => FieldMeta[] {
  const { t } = useTranslation();
  const offersCopyFields = useCollectionCopyRulesEnabled();
  const offersMissingFromSet = useSetCompletionEnabled();
  return useCallback(
    (fieldDefinitions: FieldMeta[]) => {
      const withCopyFields = offersCopyFields
        ? withCollectionCopyRuleFields(fieldDefinitions, {
            collectionPrintingCopies: t("rules.scanRuleFields.collectionPrintingCopies"),
            collectionNameCopies: t("rules.scanRuleFields.collectionNameCopies"),
          })
        : fieldDefinitions;
      return offersMissingFromSet
        ? withSetCompletionRuleFields(withCopyFields, gameKey, {
            missingFromSet: t("rules.scanRuleFields.missingFromSet"),
            missingFromPlayset: t("rules.scanRuleFields.missingFromPlayset"),
          })
        : withCopyFields;
    },
    [gameKey, offersCopyFields, offersMissingFromSet, t],
  );
}
