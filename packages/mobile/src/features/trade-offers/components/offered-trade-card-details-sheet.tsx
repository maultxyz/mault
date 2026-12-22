import { CARD_CONDITIONS, CARD_LANGUAGES, LANGUAGE_LABELS, isCardCondition, isCardLanguage } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { OptionSheet } from "@/components/ui/option-sheet";
import { OFFERED_TRADE_CARD_FOIL_OPTION, OFFERED_TRADE_CARD_LANGUAGE_OPTION_PREFIX } from "@/lib/constants/trade";
import type { OfferedTradeCardDetailsSheetProps } from "@/lib/interfaces/trade";

export function OfferedTradeCardDetailsSheet({
  card,
  onToggleFoil,
  onConditionChange,
  defaultLanguage,
  onLanguageChange,
  onClose,
}: OfferedTradeCardDetailsSheetProps) {
  const { t } = useTranslation();
  const choosesLanguage = defaultLanguage != null && onLanguageChange != null;
  const selectedLanguage = card?.language ?? defaultLanguage;
  return (
    <OptionSheet
      visible={!!card}
      title={card?.name ?? ""}
      description={t("trade.editFinishDescription")}
      options={[
        { value: OFFERED_TRADE_CARD_FOIL_OPTION, label: t("trade.foil") },
        ...CARD_CONDITIONS.map((condition) => ({
          value: condition,
          label: t("trade.conditionOption", { condition: t(`trade.conditions.${condition}`) }),
        })),
        ...(choosesLanguage
          ? CARD_LANGUAGES.map((language) => ({
              value: `${OFFERED_TRADE_CARD_LANGUAGE_OPTION_PREFIX}${language}`,
              label: t("trade.languageOption", { language: LANGUAGE_LABELS[language] ?? language }),
            }))
          : []),
      ]}
      selected={
        card
          ? [
              card.condition,
              ...(card.isFoil ? [OFFERED_TRADE_CARD_FOIL_OPTION] : []),
              ...(choosesLanguage && selectedLanguage
                ? [`${OFFERED_TRADE_CARD_LANGUAGE_OPTION_PREFIX}${selectedLanguage}`]
                : []),
            ]
          : []
      }
      onSelect={(value) => {
        if (!card) return;
        if (value === OFFERED_TRADE_CARD_FOIL_OPTION) onToggleFoil(card);
        else if (isCardCondition(value)) onConditionChange(card, value);
        else if (choosesLanguage && value.startsWith(OFFERED_TRADE_CARD_LANGUAGE_OPTION_PREFIX)) {
          const language = value.slice(OFFERED_TRADE_CARD_LANGUAGE_OPTION_PREFIX.length);
          if (isCardLanguage(language)) {
            onLanguageChange(card, language === defaultLanguage ? undefined : language);
          }
        }
      }}
      onClose={onClose}
    />
  );
}
