import { collectionLanguageForMatching, LANGUAGE_LABELS } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { OptionSheet } from "@/components/ui/option-sheet";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { gameLanguagesQueryOptions, gamesQueryOptions } from "@/features/games/api/games";
import { NEW_COLLECTION_FALLBACK_LANGUAGES } from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type { BuyNewCollectionFieldsProps } from "@/lib/interfaces/business";

export function BuyNewCollectionFields({ form }: BuyNewCollectionFieldsProps) {
  const { t } = useTranslation();
  const [sheet, setSheet] = useState<"game" | "language" | null>(null);
  const { data: games = [] } = useQuery(gamesQueryOptions);
  const activeGames = games.filter((game) => game.isActive);
  const gameGuid = form.watch("newCollectionGameGuid");
  const lang = form.watch("newCollectionLang");
  const customerName = form.watch("name");
  const { data: languages } = useQuery(gameLanguagesQueryOptions(gameGuid || null));
  const languageOptions = languages?.length === 0 ? NEW_COLLECTION_FALLBACK_LANGUAGES : languages;
  const gameKey = games.find((game) => game.guid === gameGuid)?.key;
  const onlyGameGuid = activeGames.length === 1 ? activeGames[0].guid : undefined;
  const suggestedLanguage = languageOptions
    ? collectionLanguageForMatching({ lang, matchAllLanguages: true }, gameKey, languageOptions)
    : undefined;
  const gameError = form.formState.errors.newCollectionGameGuid?.message;

  useEffect(() => {
    if (!gameGuid && onlyGameGuid) form.setValue("newCollectionGameGuid", onlyGameGuid);
  }, [gameGuid, onlyGameGuid, form]);

  useEffect(() => {
    if (suggestedLanguage && suggestedLanguage !== form.getValues("newCollectionLang")) {
      form.setValue("newCollectionLang", suggestedLanguage);
    }
  }, [suggestedLanguage, form]);

  return (
    <>
      <Controller
        control={form.control}
        name="newCollectionName"
        render={({ field, fieldState }) => (
          <TextField
            label={t("business.transfer.newName")}
            placeholder={customerName || t("business.intake.newCollection.namePlaceholder")}
            value={field.value}
            onBlur={field.onBlur}
            onChangeText={field.onChange}
            error={fieldState.error ? translateFormErrorMessage(t, fieldState.error.message) : undefined}
          />
        )}
      />
      <AppText size="xs" tone="secondary">
        {t("business.intake.newCollection.nameHint")}
      </AppText>
      <View style={{ gap: SPACING.xs }}>
        <SelectField
          label={t("business.intake.newCollection.game")}
          value={activeGames.find((game) => game.guid === gameGuid)?.name ?? null}
          placeholder={t("business.intake.newCollection.chooseGame")}
          onPress={() => setSheet("game")}
        />
        {gameError ? (
          <AppText size="xs" tone="destructive" accessibilityLiveRegion="polite">
            {translateFormErrorMessage(t, gameError)}
          </AppText>
        ) : null}
      </View>
      <SelectField
        label={t("business.intake.newCollection.language")}
        value={lang ? (LANGUAGE_LABELS[lang] ?? lang) : null}
        placeholder={t("business.intake.newCollection.chooseLanguage")}
        disabled={!languageOptions || languageOptions.length <= 1}
        onPress={() => setSheet("language")}
      />
      <OptionSheet
        visible={sheet === "game"}
        title={t("business.intake.newCollection.game")}
        options={activeGames.map((game) => ({ value: game.guid, label: game.name }))}
        selected={[gameGuid]}
        onSelect={(value) => {
          setSheet(null);
          form.setValue("newCollectionLang", "");
          form.setValue("newCollectionGameGuid", value, { shouldValidate: true });
        }}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === "language"}
        title={t("business.intake.newCollection.language")}
        options={(languageOptions ?? []).map((language) => ({
          value: language,
          label: LANGUAGE_LABELS[language] ?? language,
        }))}
        selected={[lang]}
        onSelect={(value) => {
          setSheet(null);
          form.setValue("newCollectionLang", value, { shouldValidate: true });
        }}
        onClose={() => setSheet(null)}
      />
    </>
  );
}
