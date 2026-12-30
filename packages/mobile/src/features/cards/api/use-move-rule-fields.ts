import { useMemo } from "react";
import {
  withCardKingdomBuylistRuleFieldsWhenReleased,
  withCollectorNumberRuleFieldWhenReleased,
  withDeprecatedDefaultRuleFields,
  withManapoolPriceRuleFieldWhenReleased,
  withPriceSourceRuleFieldsWhenReleased,
  withScanRuleFields,
  type Collection,
  type FieldMeta,
} from "@magic-vault/shared";
import { useWithCardLanguageRuleField } from "@/features/rules/api/use-card-language-rule-field";
import {
  useCardKingdomBuylistRulesEnabled,
  useScanRuleFieldLabels,
} from "@/features/rules/api/use-card-kingdom-buylist-rules";
import { useCollectorNumberRulesEnabled } from "@/features/rules/api/use-collector-number-rules-enabled";
import { usePriceSourceRuleFieldsEnabled } from "@/features/rules/api/use-price-source-rule-fields-enabled";
import { useManapoolPricesEnabled } from "@/features/cards/api/use-manapool-prices-enabled";

export function useMoveRuleFields(game: Collection["game"]): FieldMeta[] {
  const languageScope = useMemo(() => ({ game, matchAllLanguages: true }), [game]);
  const withCardLanguageRuleField = useWithCardLanguageRuleField(languageScope);
  const collectorNumberRulesEnabled = useCollectorNumberRulesEnabled();
  const cardKingdomBuylistRulesEnabled = useCardKingdomBuylistRulesEnabled();
  const priceSourceRuleFieldsEnabled = usePriceSourceRuleFieldsEnabled();
  const manapoolPricesEnabled = useManapoolPricesEnabled();
  const scanRuleFieldLabels = useScanRuleFieldLabels();
  return useMemo(
    () =>
      withDeprecatedDefaultRuleFields(
        withCardLanguageRuleField(
          withManapoolPriceRuleFieldWhenReleased(
            withPriceSourceRuleFieldsWhenReleased(
              withCardKingdomBuylistRuleFieldsWhenReleased(
                withCollectorNumberRuleFieldWhenReleased(
                  withScanRuleFields(game?.fieldDefinitions ?? [], game?.foilTypes ?? [], game?.key, scanRuleFieldLabels),
                  game?.key,
                  collectorNumberRulesEnabled,
                ),
                cardKingdomBuylistRulesEnabled,
              ),
              priceSourceRuleFieldsEnabled,
            ),
            manapoolPricesEnabled,
          ),
        ),
        game?.deprecatedDefaultFields,
      ),
    [game, cardKingdomBuylistRulesEnabled, collectorNumberRulesEnabled, manapoolPricesEnabled, priceSourceRuleFieldsEnabled, scanRuleFieldLabels, withCardLanguageRuleField],
  );
}
