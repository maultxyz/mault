import { Checkbox } from "@/components/ui/checkbox";
import type { MatchLanguagesFieldProps } from "@/lib/interfaces/collections";
import { LANGUAGE_LABELS, toggledMatchLanguages } from "@magic-vault/shared";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function MatchLanguagesField({
  languages,
  value,
  onChange,
}: MatchLanguagesFieldProps) {
  const { t } = useTranslation("collections");
  const id = useId();
  return (
    <div
      role="group"
      aria-labelledby={`${id}-label`}
      aria-describedby={`${id}-hint`}
      className="mt-2 flex flex-col gap-3 rounded-lg bg-foreground/6 p-3"
    >
      <div className="flex flex-col gap-1">
        <p id={`${id}-label`} className="text-xs font-medium">
          {t("createDialog.matchLanguagesLabel")}
        </p>
        <p id={`${id}-hint`} className="text-2xs text-foreground/70">
          {t("createDialog.matchLanguagesHint")}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-3 md:gap-y-2.5">
        {languages.map((language) => (
          <div key={language} className="flex items-center gap-2">
            <Checkbox
              id={`${id}-${language}`}
              checked={value.includes(language)}
              onCheckedChange={() => onChange(toggledMatchLanguages(value, language))}
            />
            <label htmlFor={`${id}-${language}`} className="text-control">
              {LANGUAGE_LABELS[language] ?? language}
            </label>
          </div>
        ))}
      </div>
    </div>
  );
}
