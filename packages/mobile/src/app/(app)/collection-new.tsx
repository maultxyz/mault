import { CARD_SEARCH_ALL_LANGUAGES, collectionLanguageForMatching, LANGUAGE_LABELS, newCollectionFormSchema, type NewCollectionFormValues } from "@magic-vault/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { Pill } from "@/components/ui/pill";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SelectField } from "@/components/ui/select-field";
import { SwitchRow } from "@/components/ui/switch-row";
import { TextField } from "@/components/ui/text-field";
import { checkCollectionName, collectionsQueryOptions, createCollection } from "@/features/collections/api/collections";
import { usePrivateInventoryEnabled } from "@/features/business/api/use-private-inventory-enabled";
import { announceCreatedCollection } from "@/features/collections/lib/created-collection-listener";
import { useScanTarget } from "@/features/collections/api/use-scan-target";
import { rememberScanPileCollection } from "@/features/scanner/lib/scan-pile-store";
import { MatchLanguagesField } from "@/features/collections/components/match-languages-field";
import { gameLanguagesQueryOptions, gamesQueryOptions } from "@/features/games/api/games";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useActiveOrgId } from "@/hooks/use-org";
import { useTheme } from "@/hooks/use-theme";
import { upgradeRequiredMessage } from "@/lib/api/upgrade-required-error";
import { SEARCH_DEBOUNCE_MS } from "@/lib/constants/collections";
import { SPACING } from "@/lib/constants/theme";
import { translateFormErrorMessage } from "@/lib/form-validation";

export default function NewCollectionScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  const { forIntake, initialName, initialGameGuid, initialLang, locksGame, ...pileGroup } = useLocalSearchParams<{
    gameKey?: string;
    lang?: string;
    forIntake?: string;
    initialName?: string;
    initialGameGuid?: string;
    initialLang?: string;
    locksGame?: string;
  }>();
  const isForIntake = forIntake === "1";
  const suggestedLang = initialLang ?? pileGroup.lang;
  const [sheet, setSheet] = useState<"game" | "lang" | null>(null);
  const [nameEdited, setNameEdited] = useState(false);
  const { data: games = [] } = useQuery(gamesQueryOptions);
  const { data: billing } = useQuery(billingQueryOptions(orgId));
  const collectionLimit = billing?.maxCollections ?? null;
  const collectionLimitReached = collectionLimit != null && (billing?.collectionCount ?? 0) >= collectionLimit;
  const activeGames = useMemo(() => games.filter((g) => g.isActive), [games]);
  const canSortByGame = billing?.featureFlags?.gameSortCollections === true && !isForIntake;
  const canChooseMatchLanguages = billing?.featureFlags?.collectionMatchLanguages === true;
  const canMarkPrivate = usePrivateInventoryEnabled();
  const form = useForm<NewCollectionFormValues>({
    resolver: zodResolver(newCollectionFormSchema),
    defaultValues: { name: "", gameGuid: "", lang: "", matchAllLanguages: false, matchLanguages: [], sortsByGame: false, isPrivate: false },
  });
  const sortsByGame = form.watch("sortsByGame");
  const gameGuid = form.watch("gameGuid");
  const lang = form.watch("lang");
  const matchesAllLanguages = form.watch("matchAllLanguages");
  const gameKey = games.find((game) => game.guid === gameGuid)?.key;
  const name = form.watch("name");
  const { data: languages = [] } = useQuery(gameLanguagesQueryOptions(gameGuid || null));
  const debouncedName = useDebouncedValue(name.trim(), SEARCH_DEBOUNCE_MS);
  const { data: nameAvailable = true } = useQuery({
    queryKey: ["collections", "check-name", debouncedName],
    queryFn: () => checkCollectionName(debouncedName),
    enabled: !!debouncedName,
  });

  useEffect(() => {
    if (activeGames.length === 0 || form.getValues("gameGuid")) return;
    if (initialGameGuid) {
      form.setValue("gameGuid", initialGameGuid);
      form.setValue("name", initialName ?? "");
      setNameEdited(true);
      return;
    }
    const pileGame = activeGames.find((game) => game.key === pileGroup.gameKey);
    const initialGame = pileGame ?? activeGames[0];
    form.setValue("gameGuid", initialGame.guid);
    form.setValue(
      "name",
      pileGame && pileGroup.lang
        ? t("scanPile.newCollectionName", { game: pileGame.name, language: LANGUAGE_LABELS[pileGroup.lang] ?? pileGroup.lang })
        : initialGame.name,
    );
  }, [activeGames, form, initialGameGuid, initialName, pileGroup.gameKey, pileGroup.lang, t]);

  useEffect(() => {
    if (languages.length === 1) form.setValue("lang", languages[0], { shouldValidate: true });
    else if (suggestedLang && languages.includes(suggestedLang) && !form.getValues("lang")) {
      form.setValue("lang", suggestedLang, { shouldValidate: true });
    }
  }, [languages, form, suggestedLang]);

  const suggestNameForLanguage = (nextLang: string) => {
    const game = activeGames.find((candidate) => candidate.guid === gameGuid);
    if (nameEdited || !game || !nextLang || !pileGroup.gameKey) return;
    form.setValue(
      "name",
      t("scanPile.newCollectionName", {
        game: game.name,
        language:
          nextLang === CARD_SEARCH_ALL_LANGUAGES ? t("scanPile.allLanguages") : (LANGUAGE_LABELS[nextLang] ?? nextLang),
      }),
    );
  };

  const { collection: scanTargetCollection, setScanTargetGuid } = useScanTarget();
  const create = useMutation({
    mutationFn: createCollection,
    onSuccess: (next) => {
      queryClient.setQueryData(collectionsQueryOptions(orgId).queryKey, next);
      const createdCollection = next.find((collection) => collection.isActive);
      if (createdCollection) {
        setScanTargetGuid(isForIntake && scanTargetCollection ? scanTargetCollection.guid : createdCollection.guid);
        if (isForIntake) announceCreatedCollection(createdCollection.guid);
      }
      if (createdCollection && orgId && pileGroup.gameKey && pileGroup.lang) {
        rememberScanPileCollection(orgId, pileGroup.gameKey, pileGroup.lang, createdCollection.guid);
      }
      void queryClient.invalidateQueries({ queryKey: ["org-overview"] });
      void queryClient.invalidateQueries({ queryKey: billingQueryOptions(orgId).queryKey });
      router.back();
    },
  });

  const onSubmit = form.handleSubmit((values) => {
    if (!nameAvailable || collectionLimitReached) return;
    create.mutate({
      ...values,
      name: values.name.trim(),
      lang: collectionLanguageForMatching(values, gameKey, languages),
    });
  });

  const errors = form.formState.errors;
  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader title={t("collections.new")} />
      <PinnedActionsLayout
        actions={
          <Button
            size="lg"
            label={t("collections.create")}
            loading={create.isPending}
            disabled={collectionLimitReached}
            onPress={onSubmit}
          />
        }
      >
        {collectionLimitReached ? (
          <Callout tone="info" title={t("collections.limitReached", { count: collectionLimit })} />
        ) : null}
        {create.isError ? (
          <Callout tone="destructive" title={t("collections.createFailed")} description={upgradeRequiredMessage(create.error)} />
        ) : null}
        {canSortByGame ? (
          <View style={{ gap: SPACING.xs }}>
            <SegmentedControl
              options={[
                { value: "oneGame", label: t("collections.gameSort.oneGame") },
                { value: "allGames", label: t("collections.gameSort.allGames") },
              ]}
              value={sortsByGame ? "allGames" : "oneGame"}
              onChange={(value) => {
                const nextSortsByGame = value === "allGames";
                form.setValue("sortsByGame", nextSortsByGame, { shouldValidate: true });
                if (!nameEdited) {
                  form.setValue(
                    "name",
                    nextSortsByGame
                      ? t("collections.gameSort.defaultName")
                      : (activeGames.find((g) => g.guid === gameGuid)?.name ?? ""),
                  );
                }
              }}
            />
            {sortsByGame ? (
              <AppText size="xs" tone="secondary">
                {t("collections.gameSort.description")}
              </AppText>
            ) : null}
          </View>
        ) : null}
        {sortsByGame ? null : (
          <View style={{ gap: SPACING.xs }}>
            <SelectField
              label={t("collections.gameLabel")}
              value={activeGames.find((g) => g.guid === gameGuid)?.name ?? null}
              placeholder={t("collections.gamePlaceholder")}
              disabled={locksGame === "1"}
              onPress={() => setSheet("game")}
            />
            {errors.gameGuid ? (
              <AppText size="xs" tone="destructive" accessibilityLiveRegion="polite">
                {translateFormErrorMessage(t, errors.gameGuid.message)}
              </AppText>
            ) : null}
          </View>
        )}
        <Controller
          control={form.control}
          name="name"
          render={({ field, fieldState }) => (
            <TextField
              label={t("collections.nameLabel")}
              placeholder={t("collections.namePlaceholder")}
              value={field.value}
              onBlur={field.onBlur}
              onChangeText={(text) => {
                setNameEdited(true);
                field.onChange(text);
              }}
              error={
                fieldState.error
                  ? translateFormErrorMessage(t, fieldState.error.message)
                  : !nameAvailable && debouncedName === name.trim()
                    ? t("collections.duplicateName")
                    : undefined
              }
            />
          )}
        />
        {sortsByGame || languages.length === 1 ? null : (
          <>
            <Controller
              control={form.control}
              name="matchAllLanguages"
              render={({ field }) => (
                <View style={{ gap: SPACING.xs }}>
                  <Pill label={t("collections.experimental")} />
                  <SwitchRow
                    title={t("collections.matchAllLanguagesLabel")}
                    description={t("collections.matchAllLanguagesDescription")}
                    value={field.value}
                    disabled={languages.length <= 1}
                    onValueChange={(matchAllLanguages) => {
                      field.onChange(matchAllLanguages);
                      suggestNameForLanguage(matchAllLanguages ? CARD_SEARCH_ALL_LANGUAGES : form.getValues("lang"));
                      if (matchAllLanguages && !form.getValues("lang")) {
                        form.setValue(
                          "lang",
                          collectionLanguageForMatching({ lang: "", matchAllLanguages }, gameKey, languages),
                          { shouldValidate: true },
                        );
                      }
                    }}
                  />
                  {canChooseMatchLanguages && field.value && languages.length > 1 ? (
                    <Controller
                      control={form.control}
                      name="matchLanguages"
                      render={({ field: languagesField }) => (
                        <MatchLanguagesField
                          languages={languages}
                          value={languagesField.value}
                          onChange={languagesField.onChange}
                        />
                      )}
                    />
                  ) : null}
                </View>
              )}
            />
            {matchesAllLanguages ? null : (
              <View style={{ gap: SPACING.xs }}>
                <SelectField
                  label={t("collections.langLabel")}
                  value={lang ? (LANGUAGE_LABELS[lang] ?? lang) : null}
                  placeholder={t("collections.langPlaceholder")}
                  disabled={languages.length <= 1}
                  onPress={() => setSheet("lang")}
                />
                {errors.lang ? (
                  <AppText size="xs" tone="destructive" accessibilityLiveRegion="polite">
                    {translateFormErrorMessage(t, errors.lang.message)}
                  </AppText>
                ) : null}
              </View>
            )}
          </>
        )}
        {canMarkPrivate ? (
          <Controller
            control={form.control}
            name="isPrivate"
            render={({ field }) => (
              <SwitchRow
                title={t("collections.privateLabel")}
                description={t("collections.privateDescription")}
                value={field.value}
                onValueChange={field.onChange}
              />
            )}
          />
        ) : null}
      </PinnedActionsLayout>
      <OptionSheet
        visible={sheet === "game"}
        title={t("collections.gameLabel")}
        options={activeGames.map((g) => ({ value: g.guid, label: g.name }))}
        selected={[gameGuid]}
        onSelect={(value) => {
          setSheet(null);
          form.setValue("gameGuid", value, { shouldValidate: true });
          form.setValue("lang", "");
          form.setValue("matchAllLanguages", false);
          form.setValue("matchLanguages", []);
          if (!nameEdited) form.setValue("name", activeGames.find((g) => g.guid === value)?.name ?? "");
        }}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === "lang"}
        title={t("collections.langLabel")}
        options={languages.map((code) => ({ value: code, label: LANGUAGE_LABELS[code] ?? code }))}
        selected={[lang]}
        onSelect={(value) => {
          setSheet(null);
          form.setValue("lang", value, { shouldValidate: true });
          suggestNameForLanguage(value);
        }}
        onClose={() => setSheet(null)}
      />
    </View>
  );
}
