import { LANGUAGE_LABELS, toggledMatchLanguages } from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SelectField } from "@/components/ui/select-field";
import { MatchLanguagesSheet } from "@/features/collections/components/match-languages-sheet";
import type { MatchLanguagesFieldProps } from "@/lib/interfaces/collections";

export function MatchLanguagesField({ languages, value, onChange }: MatchLanguagesFieldProps) {
  const { t } = useTranslation();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  return (
    <>
      <SelectField
        label={t("collections.matchLanguagesLabel")}
        value={value.map((language) => LANGUAGE_LABELS[language] ?? language).join(", ") || null}
        placeholder={t("collections.everyLanguage")}
        onPress={() => setIsSheetOpen(true)}
      />
      <MatchLanguagesSheet
        visible={isSheetOpen}
        title={t("collections.matchLanguagesLabel")}
        description={t("collections.matchLanguagesHint")}
        languages={languages}
        selected={value}
        onToggle={(language) => onChange(toggledMatchLanguages(value, language))}
        onClose={() => setIsSheetOpen(false)}
      />
    </>
  );
}
