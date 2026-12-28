import { useConditionGrades } from "@/hooks/use-condition-scale";
import {
  DEFAULT_CARD_LANGUAGE,
  LANGUAGE_LABELS,
  scanLanguage,
  type PublicCard,
} from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function usePublicCardCopyLine(): (entry: PublicCard) => string {
  const { t } = useTranslation("cards");
  const conditionGrades = useConditionGrades();
  return (entry) => {
    const language = scanLanguage(entry);
    return [
      conditionGrades.labelOf(entry),
      entry.isFoil ? (entry.foilType ?? t("foil")) : null,
      entry.stamp,
      language === DEFAULT_CARD_LANGUAGE ? null : (LANGUAGE_LABELS[language] ?? language),
    ]
      .filter(Boolean)
      .join(" · ");
  };
}
