import { gameLanguagesQueryOptions } from "@/features/games/api/games";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import {
  CARD_KINGDOM_BUYLIST_RULES_FLAG,
  CARD_LANGUAGE_RULES_FLAG,
  COLLECTOR_NUMBER_RULES_FLAG,
  DEPRECATED_RULE_FIELDS_FLAG,
} from "@/lib/constants/bins";
import { EMPTY_LANGUAGES } from "@/lib/constants/languages";
import type { GameRuleFieldOptions } from "@/lib/interfaces/bins";
import {
  withCardKingdomBuylistRuleFieldsWhenReleased,
  withCardLanguageRuleField,
  withCollectorNumberRuleFieldWhenReleased,
  withScanRuleFields,
  withoutRuleFieldDeprecation,
  type FieldMeta,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

export function useGameRuleFieldDefinitions({
  game,
  matchedGameOptions,
  languageUnavailableReason,
}: GameRuleFieldOptions): FieldMeta[] {
  const { t } = useTranslation("bins");
  const usesCollectorNumberRules = useFeatureFlag(COLLECTOR_NUMBER_RULES_FLAG);
  const usesCardKingdomBuylistRules = useFeatureFlag(CARD_KINGDOM_BUYLIST_RULES_FLAG);
  const usesCardLanguageRules = useFeatureFlag(CARD_LANGUAGE_RULES_FLAG);
  const usesDeprecatedRuleFields = useFeatureFlag(DEPRECATED_RULE_FIELDS_FLAG);
  const gameGuid = game?.guid;
  const gameKey = game?.key ?? null;
  const fieldDefinitions = game?.fieldDefinitions;
  const foilTypes = game?.foilTypes;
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
        {
          foil: t("scanRuleFields.foil"),
          foilType: t("scanRuleFields.foilType"),
          matchPercent: t("scanRuleFields.matchPercent"),
          marketValueUsd: t("scanRuleFields.marketValueUsd"),
          marketValueEur: t("scanRuleFields.marketValueEur"),
          cardKingdomBuylist: t("scanRuleFields.cardKingdomBuylist"),
          cardKingdomBuylistPrice: t("scanRuleFields.cardKingdomBuylistPrice"),
          collectorNumber: t("scanRuleFields.collectorNumber"),
          foilOption: t("scanRuleFields.foilOption"),
          nonFoilOption: t("scanRuleFields.nonFoilOption"),
          game: t("scanRuleFields.game"),
          stamp: t("scanRuleFields.stamp"),
        },
        matchedGameOptions,
      ),
      gameKey,
      usesCollectorNumberRules,
    );
    const scanRuleFields = withCardKingdomBuylistRuleFieldsWhenReleased(
      releasedFields,
      usesCardKingdomBuylistRules,
    );
    return usesCardLanguageRules && gameKey
      ? withCardLanguageRuleField(scanRuleFields, {
          gameLanguages,
          label: t("scanRuleFields.language"),
          unavailableReason: languageUnavailableReason,
        })
      : scanRuleFields;
  }, [
    fieldDefinitions,
    foilTypes,
    gameKey,
    gameLanguages,
    languageUnavailableReason,
    matchedGameOptions,
    usesCardKingdomBuylistRules,
    usesCardLanguageRules,
    usesCollectorNumberRules,
    usesDeprecatedRuleFields,
    t,
  ]);
}
