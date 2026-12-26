import { DropdownMenuCheckboxItem } from "@/components/ui/dropdown-menu";
import type { ScanLanguageMenuItemsProps } from "@/lib/interfaces/scanner";
import { CARD_SEARCH_ALL_LANGUAGES, LANGUAGE_LABELS } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function ScanLanguageMenuItems({ choice }: ScanLanguageMenuItemsProps) {
  const { t } = useTranslation("scanner");
  return (
    <>
      <p className="px-2 py-1.5 text-xs text-foreground/70">
        {t("scannerControls.languageHint")}
      </p>
      <DropdownMenuCheckboxItem
        checked={choice.selected.includes(CARD_SEARCH_ALL_LANGUAGES)}
        onCheckedChange={() => choice.toggle(CARD_SEARCH_ALL_LANGUAGES)}
      >
        {t("scannerControls.everyLanguage")}
      </DropdownMenuCheckboxItem>
      {choice.languages.map((language) => (
        <DropdownMenuCheckboxItem
          key={language}
          checked={choice.selected.includes(language)}
          onCheckedChange={() => choice.toggle(language)}
        >
          {LANGUAGE_LABELS[language] ?? language}
        </DropdownMenuCheckboxItem>
      ))}
    </>
  );
}
