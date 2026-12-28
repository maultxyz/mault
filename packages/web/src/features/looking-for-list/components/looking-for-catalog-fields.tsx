import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { LookingForCatalogFieldsProps } from "@/lib/interfaces/looking-for-list";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function LookingForCatalogFields({ choice, disabled }: LookingForCatalogFieldsProps) {
  const { t } = useTranslation("org-profile");
  const gameSelectId = useId();
  const languageSelectId = useId();

  return (
    <>
      <div className="flex w-40 flex-col gap-1 max-sm:w-full">
        <label htmlFor={gameSelectId} className="text-xs text-foreground/70">
          {t("lookingFor.search.game")}
        </label>
        <Select
          value={choice.gameKey}
          disabled={disabled}
          onValueChange={(next) => choice.chooseGame(next as string)}
        >
          <SelectTrigger id={gameSelectId} className="w-full">
            <SelectValue>{choice.gameName}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {choice.games.map((option) => (
              <SelectItem key={option.key} value={option.key}>
                {option.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {choice.languages.length > 1 && (
        <div className="flex w-28 flex-col gap-1 max-sm:w-full">
          <label htmlFor={languageSelectId} className="text-xs text-foreground/70">
            {t("lookingFor.search.language")}
          </label>
          <Select
            value={choice.language}
            disabled={disabled}
            onValueChange={(next) => choice.chooseLanguage(next as string)}
          >
            <SelectTrigger id={languageSelectId} className="w-full">
              <SelectValue>{choice.language.toUpperCase()}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {choice.languages.map((option) => (
                <SelectItem key={option} value={option}>
                  {option.toUpperCase()}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </>
  );
}
