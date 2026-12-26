import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { gameLanguagesQueryOptions, gamesQueryOptions } from "@/features/games/api/games";
import { NEW_COLLECTION_FALLBACK_LANGUAGES } from "@/lib/constants/business";
import type { BuyNewCollectionFieldsProps } from "@/lib/interfaces/business";
import { collectionLanguageForMatching, LANGUAGE_LABELS } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function BuyNewCollectionFields({ form }: BuyNewCollectionFieldsProps) {
  const { t } = useTranslation("business");
  const { data: games = [] } = useQuery(gamesQueryOptions);
  const activeGames = games.filter((game) => game.isActive);
  const gameGuid = useWatch({ control: form.control, name: "newCollectionGameGuid" });
  const lang = useWatch({ control: form.control, name: "newCollectionLang" });
  const customerName = useWatch({ control: form.control, name: "name" });
  const { data: languages } = useQuery(gameLanguagesQueryOptions(gameGuid || undefined));
  const gameKey = games.find((game) => game.guid === gameGuid)?.key;
  const onlyGameGuid = activeGames.length === 1 ? activeGames[0].guid : undefined;
  const languageOptions = languages?.length === 0 ? NEW_COLLECTION_FALLBACK_LANGUAGES : languages;
  const suggestedLanguage = languageOptions
    ? collectionLanguageForMatching({ lang, matchAllLanguages: true }, gameKey, languageOptions)
    : undefined;

  useEffect(() => {
    if (!gameGuid && onlyGameGuid) {
      form.setValue("newCollectionGameGuid", onlyGameGuid, { shouldValidate: true });
    }
  }, [gameGuid, onlyGameGuid, form]);

  useEffect(() => {
    if (suggestedLanguage && suggestedLanguage !== form.getValues("newCollectionLang")) {
      form.setValue("newCollectionLang", suggestedLanguage, { shouldValidate: true });
    }
  }, [suggestedLanguage, form]);

  return (
    <div className="flex flex-col gap-3 rounded-lg border p-3 md:gap-2 md:p-2.5">
      <Controller
        name="newCollectionName"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid || undefined}>
            <FieldLabel htmlFor="buy-new-collection-name">{t("transfer.newName")}</FieldLabel>
            <Input
              {...field}
              id="buy-new-collection-name"
              placeholder={customerName || t("intake.newCollection.namePlaceholder")}
              aria-invalid={fieldState.invalid}
            />
            <FieldDescription>{t("intake.newCollection.nameHint")}</FieldDescription>
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <div className="grid gap-3 md:grid-cols-2 md:gap-2">
        <Controller
          name="newCollectionGameGuid"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor="buy-new-collection-game">{t("intake.newCollection.game")}</FieldLabel>
              <Select
                value={field.value}
                onValueChange={(value) => {
                  field.onChange(value ?? "");
                  form.setValue("newCollectionLang", "", { shouldValidate: true });
                }}
              >
                <SelectTrigger id="buy-new-collection-game" aria-invalid={fieldState.invalid}>
                  <SelectValue>
                    {activeGames.find((game) => game.guid === field.value)?.name ??
                      t("intake.newCollection.chooseGame")}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {activeGames.map((game) => (
                    <SelectItem key={game.guid} value={game.guid}>
                      {game.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          name="newCollectionLang"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field>
              <FieldLabel htmlFor="buy-new-collection-language">
                {t("intake.newCollection.language")}
              </FieldLabel>
              <Select value={field.value} onValueChange={(value) => field.onChange(value ?? "")}>
                <SelectTrigger
                  id="buy-new-collection-language"
                  disabled={!languageOptions || languageOptions.length <= 1}
                  aria-invalid={fieldState.invalid}
                >
                  <SelectValue>
                    {LANGUAGE_LABELS[field.value] ?? (field.value || t("intake.newCollection.chooseLanguage"))}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {languageOptions?.map((language) => (
                    <SelectItem key={language} value={language}>
                      {LANGUAGE_LABELS[language] ?? language}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
        />
      </div>
    </div>
  );
}
