import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useNavigation, usePreventRemove } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import {
  ALPHABET_IGNORED_WORDS_MAX,
  alphabetIgnoredWordsFromText,
  alphabetIgnoredWordsText,
  CHAOS_BIN_SIZE_MAX,
  getCatchAllBin,
  missingAlphabetIgnoredWords,
  normalizeAlphabetIgnoredWords,
  presetMatchGameKeys,
  SCAN_ONLY_DEFAULT_BIN,
  SCAN_RULE_GAME_FIELD,
  buildStoragePlanRows,
  summarizeStoragePlan,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Input } from "@/components/ui/input";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { SaveBar } from "@/components/ui/save-bar";
import { SectionHeader } from "@/components/ui/section-header";
import { SwitchRow } from "@/components/ui/switch-row";
import { TextField } from "@/components/ui/text-field";
import { binSetsQueryOptions } from "@/features/devices/api/devices";
import { gamesQueryOptions } from "@/features/games/api/games";
import { billingQueryOptions } from "@/features/org/api/billing";
import { resetAutoAssign } from "@/features/rules/api/bin-sets";
import { useStoragePlanDraft } from "@/features/rules/api/use-storage-plan-draft";
import { closeStoragePlanDraft, openStoragePlanDraft } from "@/features/rules/lib/storage-plan-draft";
import { storageLocationsQueryOptions } from "@/features/storage/api/storage";
import { useRulesData } from "@/features/rules/api/use-rules-data";
import { applyMode } from "@/features/rules/lib/apply-mode";
import { orderSortSaveErrorMessage } from "@/features/rules/lib/order-sort";
import { OrderSortSaveError } from "@/lib/api/order-sort-save-error";
import { modeSchema } from "@/features/rules/lib/mode-schema";
import { AUTO_ASSIGN_EXCLUDED_FIELD_TYPES, binSetMode, isSameStoragePlan } from "@magic-vault/shared";
import { useActiveOrgId } from "@/hooks/use-org";
import { useTheme } from "@/hooks/use-theme";
import { upgradeRequiredMessage } from "@/lib/api/upgrade-required-error";
import { SORTING_MODES } from "@/lib/constants/rules";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { ModeFormValues } from "@/lib/interfaces/forms";
import type { ModePicker } from "@/lib/interfaces/rules";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";

export default function SortingModeScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  const {
    activeSet,
    bins,
    collection,
    fieldDefinitions,
    gameGuid,
    isPending: isRulesDataPending,
    isError: isRulesDataError,
    refetch: refetchRulesData,
    isRefetching: isRefetchingRulesData,
  } = useRulesData();
  const { data: billing } = useQuery(billingQueryOptions(orgId));
  const { data: games = [] } = useQuery(gamesQueryOptions);
  const otherGames = games.filter((game) => game.isActive && game.key !== collection?.game?.key);
  const [picker, setPicker] = useState<ModePicker | null>(null);
  const storageLocked = billing?.storage === false;
  const isAlphabetIgnoredWordsEnabled = billing?.featureFlags?.alphabetIgnoredWords === true;
  const isOrderSortEnabled = billing?.featureFlags?.orderSort === true;
  const { data: storageLocations = [] } = useQuery(storageLocationsQueryOptions(orgId, !storageLocked));
  const catchAll = getCatchAllBin(bins)?.binNumber;

  const serverValues = useMemo<ModeFormValues | undefined>(
    () =>
      activeSet
        ? {
            mode: binSetMode(activeSet),
            autoAssignField: activeSet.autoAssignField ?? null,
            matchGameKeys: presetMatchGameKeys(activeSet),
            scanOnlyMatchedBin: activeSet.scanOnlyBin ?? catchAll ?? SCAN_ONLY_DEFAULT_BIN,
            scanOnlyUnmatchedBin: catchAll ?? SCAN_ONLY_DEFAULT_BIN,
            chaosBinSize: activeSet.chaosBinSize != null ? String(activeSet.chaosBinSize) : "",
            alphabetIgnoredWordsText: alphabetIgnoredWordsText(activeSet.alphabetIgnoredWords ?? []),
            skipSaving: !!activeSet.skipSaving,
            isResortMode: !!activeSet.isResortMode,
            fillStorageLocationGuids: activeSet.fillStorageLocationGuids ?? [],
            fillStorageLocationBins: activeSet.fillStorageLocationBins ?? {},
          }
        : undefined,
    [activeSet, catchAll],
  );
  const form = useForm<ModeFormValues>({
    resolver: zodResolver(modeSchema),
    values: serverValues,
    resetOptions: { keepDirtyValues: true },
  });
  const { isDirty } = form.formState;
  const mode = form.watch("mode");
  const autoAssignField = form.watch("autoAssignField");
  const matchGameKeys = form.watch("matchGameKeys");
  const fillStorageLocationGuids = form.watch("fillStorageLocationGuids");
  const storagePlanDraft = useStoragePlanDraft();
  const storagePlan = summarizeStoragePlan(buildStoragePlanRows(fillStorageLocationGuids, storageLocations, bins));
  const storagePlanSubtitle =
    storagePlan.total === 0
      ? t("rules.mode.storagePlan.off")
      : t("rules.mode.storagePlan.summary", {
          range:
            storagePlan.firstName === storagePlan.lastName
              ? storagePlan.firstName
              : t("rules.mode.storagePlan.range", { first: storagePlan.firstName, last: storagePlan.lastName }),
          full: storagePlan.full,
          count: storagePlan.total,
        });
  useEffect(() => {
    if (!storagePlanDraft.isOpen) return;
    const draft = {
      fillStorageLocationGuids: storagePlanDraft.locationGuids,
      fillStorageLocationBins: storagePlanDraft.binAssignments,
    };
    if (!isSameStoragePlan(form.getValues(), draft)) {
      form.setValue("fillStorageLocationGuids", draft.fillStorageLocationGuids, { shouldDirty: true });
      form.setValue("fillStorageLocationBins", draft.fillStorageLocationBins, { shouldDirty: true });
    }
  }, [form, storagePlanDraft]);
  useEffect(() => closeStoragePlanDraft, []);
  const toggleMatchGame = (gameKey: string) =>
    form.setValue(
      "matchGameKeys",
      matchGameKeys.includes(gameKey) ? matchGameKeys.filter((key) => key !== gameKey) : [...matchGameKeys, gameKey],
      { shouldDirty: true },
    );
  const savedMode = binSetMode(activeSet);
  const eligibleFields = fieldDefinitions.filter((f) => !AUTO_ASSIGN_EXCLUDED_FIELD_TYPES.includes(f.type));
  const chaosLocked = billing?.chaosSort === false && !activeSet?.isChaosMode;
  const repackLocked = billing?.repacks === false && !activeSet?.isRepackMode;
  const orderSortLocked = billing?.orderSort === false && !activeSet?.isOrderSortMode;
  const editable = !!activeSet?.isActive;
  const sortingModeOptions = SORTING_MODES.filter(
    (option) => option !== "order-sort" || isOrderSortEnabled || savedMode === "order-sort",
  );

  const save = useMutation({
    mutationFn: (values: ModeFormValues) =>
      activeSet && serverValues
        ? applyMode(activeSet, bins, gameGuid, serverValues, values)
        : Promise.resolve(null),
    onSuccess: async (next, values) => {
      if (next) queryClient.setQueryData(binSetsQueryOptions(orgId).queryKey, next);
      form.reset(values);
      await queryClient.invalidateQueries({ queryKey: ["bin-sets"] });
    },
  });
  const reset = useMutation({
    mutationFn: () => (activeSet ? resetAutoAssign(activeSet.guid) : Promise.resolve(null)),
    onSuccess: (next) => {
      if (next) queryClient.setQueryData(binSetsQueryOptions(orgId).queryKey, next);
    },
  });

  usePreventRemove(isDirty && !save.isPending, ({ data }) => {
    Alert.alert(t("common.discardTitle"), t("common.discardDescription"), [
      { text: t("common.keepEditing"), style: "cancel" },
      { text: t("common.discard"), style: "destructive", onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  const binOptions = bins.map((bin) => ({ value: String(bin.binNumber), label: t("rules.bin", { number: bin.binNumber }) }));
  const fieldLabel = (field: string | null) => eligibleFields.find((f) => f.field === field)?.label ?? null;

  const confirmReset = () =>
    Alert.alert(t("rules.mode.resetTitle"), t("rules.mode.resetDescription"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("rules.mode.reset"), style: "destructive", onPress: () => reset.mutate() },
    ]);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <PageHeader title={t("rules.mode.title")} subtitle={activeSet?.name} onBack={() => router.back()} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: SCREEN_GUTTER, paddingTop: SCREEN_GUTTER, paddingBottom: SPACING.xxl * 2, gap: SPACING.lg + SPACING.xs }}
      >
        {isRulesDataError && !activeSet ? (
          <QueryErrorState
            title={t("rules.loadFailed")}
            onRetry={() => void refetchRulesData()}
            isRetrying={isRefetchingRulesData}
          />
        ) : isRulesDataPending ? (
          <ListSkeleton rows={SORTING_MODES.length} leading="none" hasSubtitle hasTrailing={false} />
        ) : (
          <>
            {!editable ? <Callout tone="info" title={t("rules.noActiveTitle")} description={t("rules.noActiveDescription")} /> : null}
            {reset.isError ? <Callout tone="destructive" title={t("rules.mode.resetFailed")} error={reset.error} /> : null}

            <Controller
              control={form.control}
              name="mode"
              render={({ field }) => (
                <ListGroup>
                  {sortingModeOptions.map((option) => {
                    const locked =
                      (option === "chaos" && chaosLocked) ||
                      (option === "repack" && repackLocked) ||
                      (option === "order-sort" && orderSortLocked);
                    const unavailable = option === "game-sort" && otherGames.length === 0;
                    return (
                      <ListRow
                        key={option}
                        title={t(`rules.modes.${option}.title`)}
                        subtitle={locked ? t("rules.mode.featureLocked") : t(`rules.modes.${option}.description`)}
                        selected={field.value === option}
                        subtitleNumberOfLines={0}
                        disabled={!editable || locked || unavailable}
                        onPress={() => {
                          field.onChange(option);
                          if (
                            option === "auto-assign" &&
                            (!autoAssignField || autoAssignField === SCAN_RULE_GAME_FIELD) &&
                            eligibleFields[0]
                          ) {
                            form.setValue("autoAssignField", eligibleFields[0].field, { shouldDirty: true });
                          }
                          if (option === "game-sort" || option === "order-sort") {
                            form.setValue("skipSaving", true, { shouldDirty: true });
                            form.setValue("isResortMode", false, { shouldDirty: true });
                          }
                        }}
                      />
                    );
                  })}
                </ListGroup>
              )}
            />

            {mode === "scan-only" ? (
              <View style={{ gap: SPACING.sm }}>
                <SectionHeader title={t("rules.modes.scan-only.title")} />
                <ListGroup>
                  <ListRow
                    title={t("rules.mode.matchedBin")}
                    subtitle={t("rules.mode.matchedBinDescription")}
                    value={t("rules.bin", { number: form.watch("scanOnlyMatchedBin") })}
                    disabled={!editable}
                    onPress={() => setPicker("matched")}
                  />
                  <ListRow
                    title={t("rules.mode.unmatchedBin")}
                    subtitle={t("rules.mode.unmatchedBinDescription")}
                    value={t("rules.bin", { number: form.watch("scanOnlyUnmatchedBin") })}
                    disabled={!editable}
                    onPress={() => setPicker("unmatched")}
                  />
                </ListGroup>
              </View>
            ) : null}

            {mode === "auto-assign" ? (
              <View style={{ gap: SPACING.sm }}>
                <SectionHeader title={t("rules.modes.auto-assign.title")} />
                <ListGroup>
                  <ListRow
                    title={t("rules.mode.autoAssignField")}
                    value={fieldLabel(autoAssignField) ?? t("rules.chooseField")}
                    disabled={!editable || eligibleFields.length === 0}
                    onPress={() => setPicker("field")}
                  />
                  {savedMode === "auto-assign" ? (
                    <ListRow
                      icon="refresh"
                      tone="destructive"
                      title={t("rules.mode.reset")}
                      subtitle={t("rules.mode.resetHint")}
                      disabled={!editable || reset.isPending}
                      onPress={confirmReset}
                    />
                  ) : null}
                </ListGroup>
              </View>
            ) : null}

            {mode === "game-sort" ? (
              <View style={{ gap: SPACING.sm }}>
                <SectionHeader title={t("rules.mode.matchGames")} />
                <ListGroup>
                  {otherGames.map((game) => (
                    <ListRow
                      key={game.key}
                      title={game.name}
                      selected={matchGameKeys.includes(game.key)}
                      disabled={!editable}
                      onPress={() => toggleMatchGame(game.key)}
                    />
                  ))}
                  {savedMode === "game-sort" ? (
                    <ListRow
                      icon="refresh"
                      tone="destructive"
                      title={t("rules.mode.reset")}
                      subtitle={t("rules.mode.resetHint")}
                      disabled={!editable || reset.isPending}
                      onPress={confirmReset}
                    />
                  ) : null}
                </ListGroup>
                {matchGameKeys.length === 0 ? (
                  <Callout tone="warning" title={t("rules.mode.matchGamesEmpty")} />
                ) : (
                  <AppText size="xs" tone="secondary">
                    {t("rules.mode.matchGamesHint")}
                  </AppText>
                )}
              </View>
            ) : null}

            {mode === "chaos" ? (
              <View style={{ gap: SPACING.sm }}>
                <SectionHeader title={t("rules.modes.chaos.title")} />
                <Controller
                  control={form.control}
                  name="chaosBinSize"
                  render={({ field }) => (
                    <ListGroup>
                      <ListRow
                        title={t("rules.mode.chaosBinSize")}
                        subtitle={t("rules.mode.chaosBinSizeDescription")}
                        rightIsInteractive
                        right={
                          <Input
                            compact
                            accessibilityLabel={t("rules.mode.chaosBinSize")}
                            keyboardType="number-pad"
                            placeholder={t("rules.mode.chaosBinSizePlaceholder")}
                            editable={editable}
                            value={field.value}
                            onChangeText={(text) => {
                              const digits = text.replace(/\D/g, "");
                              field.onChange(digits === "" ? "" : String(Math.min(Math.max(Number(digits), 1), CHAOS_BIN_SIZE_MAX)));
                            }}
                          />
                        }
                      />
                    </ListGroup>
                  )}
                />
              </View>
            ) : null}

            {mode === "repack" ? (
              savedMode === "repack" ? (
                <ListGroup>
                  <ListRow
                    icon="rules"
                    title={t("rules.repack.title")}
                    subtitle={t("rules.repack.slotCount", { count: activeSet?.repackSlots.length ?? 0 })}
                    onPress={() => router.push("/rules/repack")}
                  />
                </ListGroup>
              ) : (
                <Callout tone="info" title={t("rules.mode.repackSaveFirst")} />
              )
            ) : null}

            {mode === "alphabet" && isAlphabetIgnoredWordsEnabled ? (
              <Controller
                control={form.control}
                name="alphabetIgnoredWordsText"
                render={({ field }) => {
                  const currentIgnoredWords = alphabetIgnoredWordsFromText(field.value);
                  const missingSuggestedWords = missingAlphabetIgnoredWords(
                    currentIgnoredWords,
                    alphabetIgnoredWordsFromText(t("rules.mode.alphabetSuggestedIgnoredWords")),
                  );
                  return (
                    <View style={{ gap: SPACING.sm }}>
                      <TextField
                        label={t("rules.mode.alphabetIgnoredWords")}
                        placeholder={t("rules.mode.alphabetIgnoredWordsPlaceholder")}
                        value={field.value}
                        onBlur={field.onBlur}
                        onChangeText={field.onChange}
                        editable={editable}
                        autoCorrect={false}
                        autoCapitalize="words"
                      />
                      <AppText size="xs" tone="secondary">
                        {t("rules.mode.alphabetIgnoredWordsDescription", { max: ALPHABET_IGNORED_WORDS_MAX })}
                      </AppText>
                      {missingSuggestedWords.length > 0 ? (
                        <Button
                          variant="secondary"
                          icon="plus"
                          disabled={!editable}
                          label={t("rules.mode.alphabetIgnoreSuggestedWords", {
                            words: alphabetIgnoredWordsText(missingSuggestedWords),
                          })}
                          onPress={() =>
                            field.onChange(
                              alphabetIgnoredWordsText(
                                normalizeAlphabetIgnoredWords([...currentIgnoredWords, ...missingSuggestedWords]),
                              ),
                            )
                          }
                        />
                      ) : null}
                    </View>
                  );
                }}
              />
            ) : null}

            {mode === "alphabet" ? <AppText size="sm" tone="secondary">{t("rules.mode.alphabetHint")}</AppText> : null}
            {mode === "order-sort" ? <AppText size="sm" tone="secondary">{t("rules.mode.orderSortHint")}</AppText> : null}

            <ListGroup>
              <ListRow
                icon="storage"
                title={t("rules.mode.storagePlan.title")}
                subtitle={storageLocked ? t("rules.mode.storagePlan.locked") : storagePlanSubtitle}
                disabled={!editable || storageLocked}
                onPress={() => {
                  openStoragePlanDraft(fillStorageLocationGuids, form.getValues("fillStorageLocationBins"));
                  router.push("/storage-plan");
                }}
              />
            </ListGroup>

            <Controller
              control={form.control}
              name="skipSaving"
              render={({ field }) => (
                <SwitchRow
                  title={t("rules.mode.skipSaving")}
                  description={t("rules.mode.skipSavingDescription")}
                  value={field.value}
                  disabled={!editable}
                  onValueChange={(checked) => {
                    field.onChange(checked);
                    if (checked) form.setValue("isResortMode", false, { shouldDirty: true });
                  }}
                />
              )}
            />
            <Controller
              control={form.control}
              name="isResortMode"
              render={({ field }) => (
                <SwitchRow
                  title={t("rules.mode.resort")}
                  description={t("rules.mode.resortDescription")}
                  value={field.value}
                  disabled={!editable}
                  onValueChange={(checked) => {
                    field.onChange(checked);
                    if (checked) form.setValue("skipSaving", false, { shouldDirty: true });
                  }}
                />
              )}
            />
          </>
        )}
      </ScrollView>
      <OptionSheet
        visible={picker === "matched" || picker === "unmatched"}
        title={picker === "unmatched" ? t("rules.mode.unmatchedBin") : t("rules.mode.matchedBin")}
        options={binOptions}
        selected={[String(form.watch(picker === "unmatched" ? "scanOnlyUnmatchedBin" : "scanOnlyMatchedBin"))]}
        onSelect={(value) => {
          form.setValue(picker === "unmatched" ? "scanOnlyUnmatchedBin" : "scanOnlyMatchedBin", Number(value), {
            shouldDirty: true,
          });
          setPicker(null);
        }}
        onClose={() => setPicker(null)}
      />
      <OptionSheet
        visible={picker === "field"}
        title={t("rules.mode.autoAssignField")}
        options={eligibleFields.map((f) => ({ value: f.field, label: f.label }))}
        selected={autoAssignField ? [autoAssignField] : []}
        onSelect={(value) => {
          form.setValue("autoAssignField", value, { shouldDirty: true });
          setPicker(null);
        }}
        onClose={() => setPicker(null)}
      />
      <SaveBar
        visible={isDirty && editable}
        saving={save.isPending}
        onSave={form.handleSubmit((values) => save.mutate(values))}
        onDiscard={() => form.reset(undefined, DISCARD_RESET_OPTIONS)}
        errorMessage={
          save.error instanceof OrderSortSaveError
            ? orderSortSaveErrorMessage(save.error, t)
            : save.isError
              ? [t("rules.mode.saveFailed"), upgradeRequiredMessage(save.error)].filter(Boolean).join(". ")
              : undefined
        }
      />
    </KeyboardAvoidingView>
  );
}
