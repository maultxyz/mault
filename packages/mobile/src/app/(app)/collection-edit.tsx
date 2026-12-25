import { collectionLanguageForMatching, LANGUAGE_LABELS } from "@magic-vault/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { Pill } from "@/components/ui/pill";
import { SelectField } from "@/components/ui/select-field";
import { SwitchRow } from "@/components/ui/switch-row";
import { SwitchRowSkeleton } from "@/components/ui/switch-row-skeleton";
import { TextField } from "@/components/ui/text-field";
import { checkCollectionName, collectionsQueryOptions, updateCollection } from "@/features/collections/api/collections";
import { usePrivateInventoryEnabled } from "@/features/business/api/use-private-inventory-enabled";
import { MatchLanguagesField } from "@/features/collections/components/match-languages-field";
import { gameLanguagesQueryOptions } from "@/features/games/api/games";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";
import { useTheme } from "@/hooks/use-theme";
import { SEARCH_DEBOUNCE_MS } from "@/lib/constants/collections";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import { editCollectionFormSchema, type EditCollectionFormValues } from "@magic-vault/shared";
import { translateFormErrorMessage } from "@/lib/form-validation";

export default function EditCollectionScreen() {
  const { guid } = useLocalSearchParams<{ guid: string }>();
  const { t } = useTranslation();
  const colors = useTheme();
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  const options = collectionsQueryOptions(orgId);
  const { data: billing } = useQuery(billingQueryOptions(orgId));
  const canChooseMatchLanguages = billing?.featureFlags?.collectionMatchLanguages === true;
  const { data: collections, isPending: collectionsPending } = useQuery(options);
  const collection = collections?.find((c) => c.guid === guid);
  const [languageSheetOpen, setLanguageSheetOpen] = useState(false);
  const canMarkPrivate = usePrivateInventoryEnabled();
  const form = useForm<EditCollectionFormValues>({
    resolver: zodResolver(editCollectionFormSchema),
    values: {
      name: collection?.name ?? "",
      lang: collection?.lang ?? "",
      matchAllLanguages: collection?.matchAllLanguages ?? false,
      matchLanguages: collection?.matchLanguages ?? [],
      isPrivate: collection?.isPrivate === true,
    },
    resetOptions: { keepDirtyValues: true },
  });
  const name = form.watch("name");
  const lang = form.watch("lang");
  const matchesAllLanguages = form.watch("matchAllLanguages");
  const { data: syncedLanguages = [] } = useQuery(gameLanguagesQueryOptions(collection?.game?.guid ?? null));
  const languages = useMemo(() => {
    const available = new Set(syncedLanguages);
    if (collection?.lang) available.add(collection.lang);
    return [...available].sort();
  }, [syncedLanguages, collection?.lang]);
  const debouncedName = useDebouncedValue(name.trim(), SEARCH_DEBOUNCE_MS);
  const { data: nameAvailable = true } = useQuery({
    queryKey: ["collections", "check-name", debouncedName, guid],
    queryFn: () => checkCollectionName(debouncedName, guid),
    enabled: !!debouncedName && debouncedName !== collection?.name,
  });
  const save = useMutation({
    mutationFn: (values: EditCollectionFormValues) => updateCollection(guid, values),
    onMutate: async (values) => {
      await queryClient.cancelQueries({ queryKey: options.queryKey });
      const previous = queryClient.getQueryData(options.queryKey);
      queryClient.setQueryData(options.queryKey, (current) =>
        current?.map((item) =>
          item.guid === guid ? { ...item, ...values, isPrivate: values.isPrivate || undefined } : item,
        ),
      );
      return { previous };
    },
    onSuccess: (next) => {
      queryClient.setQueryData(options.queryKey, next);
      router.back();
    },
    onError: (_error, _values, context) => {
      if (context) queryClient.setQueryData(options.queryKey, context.previous);
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: options.queryKey }),
  });

  if (!collection) {
    return (
      <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
        <PageHeader title={t("collections.editTitle")} subtitle={t("collections.editDescription")} />
        <View style={{ padding: SCREEN_GUTTER }}>
          {collectionsPending ? (
            <View style={{ gap: SPACING.lg }}>
              <FormSkeleton fields={2} />
              <SwitchRowSkeleton hasDescription />
            </View>
          ) : (
            <EmptyState
              icon="collections"
              title={t("collections.notFoundTitle")}
              description={t("collections.notFoundDescription")}
            />
          )}
        </View>
      </View>
    );
  }

  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader title={t("collections.editTitle")} subtitle={t("collections.editDescription")} />
      <PinnedActionsLayout
        actions={
          <Button
            size="lg"
            label={t("collections.save")}
            loading={save.isPending}
            disabled={!form.formState.isDirty}
            onPress={form.handleSubmit((values) => {
              if (nameAvailable) {
                save.mutate({
                  ...values,
                  name: values.name.trim(),
                  lang: collectionLanguageForMatching(values, collection.game?.key, languages),
                });
              }
            })}
          />
        }
      >
        {save.isError ? <Callout tone="destructive" title={t("collections.editFailed")} error={save.error} /> : null}
        <Controller
          control={form.control}
          name="name"
          render={({ field, fieldState }) => (
            <TextField
              label={t("collections.nameLabel")}
              value={field.value}
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              returnKeyType="done"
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
                onValueChange={field.onChange}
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
          <SelectField
            label={t("collections.langLabel")}
            value={lang ? (LANGUAGE_LABELS[lang] ?? lang) : null}
            placeholder={t("collections.langPlaceholder")}
            disabled={languages.length <= 1}
            onPress={() => setLanguageSheetOpen(true)}
          />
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
        visible={languageSheetOpen}
        title={t("collections.langLabel")}
        options={languages.map((code) => ({ value: code, label: LANGUAGE_LABELS[code] ?? code }))}
        selected={[lang]}
        onSelect={(value) => {
          setLanguageSheetOpen(false);
          form.setValue("lang", value, { shouldValidate: true, shouldDirty: true });
        }}
        onClose={() => setLanguageSheetOpen(false)}
      />
    </View>
  );
}
