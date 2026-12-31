import { gameLanguagesQueryOptions } from "@/features/games/api/games";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import {
  CARD_KINGDOM_BUYLIST_RULES_FLAG,
  CARD_LANGUAGE_RULES_FLAG,
  COLLECTOR_NUMBER_RULES_FLAG,
  DEPRECATED_RULE_FIELDS_FLAG,
  MANAPOOL_PRICES_FLAG,
  PRICE_SOURCE_RULE_FIELDS_FLAG,
} from "@/lib/constants/bins";
import { EMPTY_LANGUAGES } from "@/lib/constants/languages";
import type { GameRuleFieldOptions } from "@/lib/interfaces/bins";
import {
  withCardKingdomBuylistRuleFieldsWhenReleased,
  withCardLanguageRuleField,
  withCollectorNumberRuleFieldWhenReleased,
  withDeprecatedDefaultRuleFields,
  withManapoolPriceRuleFieldWhenReleased,
  withPriceSourceRuleFieldsWhenReleased,
  withScanRuleFields,
  withoutRuleFieldDeprecation,
  type FieldMeta,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useScanRuleFieldLabels } from "./use-scan-rule-field-labels";

export function useGameRuleFieldDefinitions({
  game,
  matchedGameOptions,
  languageUnavailableReason,
}: GameRuleFieldOptions): FieldMeta[] {
  const { t } = useTranslation("bins");
  const scanRuleFieldLabels = useScanRuleFieldLabels();
  const usesCollectorNumberRules = useFeatureFlag(COLLECTOR_NUMBER_RULES_FLAG);
  const usesCardKingdomBuylistRules = useFeatureFlag(CARD_KINGDOM_BUYLIST_RULES_FLAG);
  const usesCardLanguageRules = useFeatureFlag(CARD_LANGUAGE_RULES_FLAG);
  const usesPriceSourceRuleFields = useFeatureFlag(PRICE_SOURCE_RULE_FIELDS_FLAG);
  const usesDeprecatedRuleFields = useFeatureFlag(DEPRECATED_RULE_FIELDS_FLAG);
  const usesManapoolPrices = useFeatureFlag(MANAPOOL_PRICES_FLAG);
  const gameGuid = game?.guid;
  const gameKey = game?.key ?? null;
  const fieldDefinitions = game?.fieldDefinitions;
  const foilTypes = game?.foilTypes;
  const deprecatedDefaultFields = game?.deprecatedDefaultFields;
  const { data: gameLanguages = EMPTY_LANGUAGES } = useQuery({
    ...gameLanguagesQueryOptions(gameGuid),
    enabled: !!gameGuid && usesCardLanguageRules,
  });

  return useMemo(() => {
    const savedFields = fieldDefinitions ?? [];
    const releasedFields = withCollectorNumberRuleFieldWhenReleased(
      withScanRuleFields(
        usesDeprecatedRuleFields
          ? savedFields
          : withoutRuleFieldDeprecation(savedFields),
        foilTypes ?? [],
        gameKey,
        scanRuleFieldLabels,
        matchedGameOptions,
      ),
      gameKey,
      usesCollectorNumberRules,
    );
    const releasedScanRuleFields = withManapoolPriceRuleFieldWhenReleased(
      withPriceSourceRuleFieldsWhenReleased(
        withCardKingdomBuylistRuleFieldsWhenReleased(
          releasedFields,
          usesCardKingdomBuylistRules,
        ),
        usesPriceSourceRuleFields,
      ),
      usesManapoolPrices,
    );
    const scanRuleFields = usesDeprecatedRuleFields
      ? withDeprecatedDefaultRuleFields(releasedScanRuleFields, deprecatedDefaultFields)
      : releasedScanRuleFields;
    return usesCardLanguageRules && gameKey
      ? withCardLanguageRuleField(scanRuleFields, {
          gameLanguages,
          label: t("scanRuleFields.language"),
          unavailableReason: languageUnavailableReason,
        })
      : scanRuleFields;
  }, [
    deprecatedDefaultFields,
    fieldDefinitions,
    foilTypes,
    gameKey,
    gameLanguages,
    languageUnavailableReason,
    matchedGameOptions,
    scanRuleFieldLabels,
    usesCardKingdomBuylistRules,
    usesCardLanguageRules,
    usesCollectorNumberRules,
    usesDeprecatedRuleFields,
    usesManapoolPrices,
    usesPriceSourceRuleFields,
    t,
  ]);
}
