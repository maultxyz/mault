import {
  DEFAULT_CARD_LANGUAGE,
  LANGUAGE_LABELS,
  isCardCondition,
  scanLanguage,
  type PublicCard,
} from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function usePublicCardCopyLine(): (entry: PublicCard) => string {
  const { t } = useTranslation("cards");
  return (entry) => {
    const language = scanLanguage(entry);
    return [
      isCardCondition(entry.condition) ? t(`condition.names.${entry.condition}`) : entry.condition,
      entry.isFoil ? (entry.foilType ?? t("foil")) : null,
      entry.stamp,
      language === DEFAULT_CARD_LANGUAGE ? null : (LANGUAGE_LABELS[language] ?? language),
    ]
      .filter(Boolean)
      .join(" · ");
  };
}
