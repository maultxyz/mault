import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { withCardLanguageRuleField, type Collection, type FieldMeta } from "@magic-vault/shared";
import { billingQueryOptions } from "@/features/org/api/billing";
import { gameLanguagesQueryOptions } from "@/features/games/api/games";
import { useActiveOrgId } from "@/hooks/use-org";

export function useCardLanguageRulesEnabled(): boolean {
  const orgId = useActiveOrgId();
  const billing = useQuery(billingQueryOptions(orgId));
  return billing.data?.featureFlags?.cardLanguageRules === true;
}

export function useWithCardLanguageRuleField(
  collection: Pick<Collection, "game" | "matchAllLanguages"> | null | undefined,
): (fieldDefinitions: FieldMeta[]) => FieldMeta[] {
  const { t } = useTranslation();
  const isEnabled = useCardLanguageRulesEnabled();
  const gameGuid = collection?.game?.guid;
  const matchesAllLanguages = collection?.matchAllLanguages === true;
  const { data: gameLanguages } = useQuery({
    ...gameLanguagesQueryOptions(gameGuid ?? null),
    enabled: !!gameGuid && isEnabled,
  });
  return useCallback(
    (fieldDefinitions: FieldMeta[]) =>
      isEnabled && gameGuid
        ? withCardLanguageRuleField(fieldDefinitions, {
            gameLanguages,
            label: t("rules.scanRuleFields.language"),
            unavailableReason: matchesAllLanguages ? undefined : t("rules.languageNeedsEveryLanguage"),
          })
        : fieldDefinitions,
    [isEnabled, gameGuid, gameLanguages, matchesAllLanguages, t],
  );
}
