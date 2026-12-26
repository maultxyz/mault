import { LANGUAGE_LABELS } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { OptionSheet } from "@/components/ui/option-sheet";
import type { MatchLanguagesSheetProps } from "@/lib/interfaces/collections";

export function MatchLanguagesSheet({
  visible,
  title,
  description,
  everyLanguageValue,
  languages,
  selected,
  onToggle,
  onClose,
}: MatchLanguagesSheetProps) {
  const { t } = useTranslation();
  return (
    <OptionSheet
      visible={visible}
      title={title}
      description={description}
      options={[
        ...(everyLanguageValue ? [{ value: everyLanguageValue, label: t("collections.everyLanguage") }] : []),
        ...languages.map((language) => ({ value: language, label: LANGUAGE_LABELS[language] ?? language })),
      ]}
      selected={selected}
      onSelect={onToggle}
      onClose={onClose}
      footer={<Button size="lg" label={t("common.done")} onPress={onClose} />}
    />
  );
}
