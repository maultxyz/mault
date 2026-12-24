import { useMemo } from "react";
import {
  withCollectorNumberRuleFieldWhenReleased,
  withScanRuleFields,
  type Collection,
  type FieldMeta,
} from "@magic-vault/shared";
import { useWithCardLanguageRuleField } from "@/features/rules/api/use-card-language-rule-field";
import { useCollectorNumberRulesEnabled } from "@/features/rules/api/use-collector-number-rules-enabled";

export function useMoveRuleFields(game: Collection["game"]): FieldMeta[] {
  const languageScope = useMemo(() => ({ game, matchAllLanguages: true }), [game]);
  const withCardLanguageRuleField = useWithCardLanguageRuleField(languageScope);
  const collectorNumberRulesEnabled = useCollectorNumberRulesEnabled();
  return useMemo(
    () =>
      withCardLanguageRuleField(
        withCollectorNumberRuleFieldWhenReleased(
          withScanRuleFields(game?.fieldDefinitions ?? [], game?.foilTypes ?? [], game?.key),
          game?.key,
          collectorNumberRulesEnabled,
        ),
      ),
    [game, collectorNumberRulesEnabled, withCardLanguageRuleField],
  );
}
