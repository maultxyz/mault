import { zodResolver } from "@hookform/resolvers/zod";
import {
  CSV_EXPORT_TEMPLATE_NAME_MAX_LENGTH,
  csvExportColumnsForNewGame,
  csvExportTemplateFormSchema,
  csvExportTemplateFromFormValues,
  csvExportTemplateToFormValues,
  marketplaceByKey,
  type CsvExportTemplateFormValues,
} from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AppText } from "@/components/ui/app-text";
import { Callout } from "@/components/ui/callout";
import { OptionSheet } from "@/components/ui/option-sheet";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { useExportMarketplaces } from "@/features/business/api/use-marketplace-listings-enabled";
import { csvExportTemplatesQueryOptions, saveCsvExportTemplate } from "@/features/csv-export-templates/api/csv-export-templates";
import { CsvExportColumnsEditor } from "@/features/csv-export-templates/components/csv-export-columns-editor";
import { gamesQueryOptions } from "@/features/games/api/games";
import { SettingsPage } from "@/features/settings/components/settings-page";
import { useActiveOrgId } from "@/hooks/use-org";
import { NO_EXPORT_MARKETPLACE } from "@/lib/constants/csv-export-templates";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";
import { errorMessageWithReason } from "@/lib/error-reason";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type { CsvExportTemplateEditorProps } from "@/lib/interfaces/csv-export-templates";

export function CsvExportTemplateEditor({ templateGuid }: CsvExportTemplateEditorProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  const templatesOptions = csvExportTemplatesQueryOptions(orgId, true);
  const templates = useQuery(templatesOptions);
  const games = useQuery(gamesQueryOptions);
  const marketplaces = useExportMarketplaces();
  const activeGames = useMemo(() => (games.data ?? []).filter((game) => game.isActive), [games.data]);
  const template = templates.data?.find((candidate) => candidate.guid === templateGuid) ?? null;
  const hasLoaded = !!templates.data && !!games.data;
  const isMissing = hasLoaded && (templateGuid !== null ? !template : activeGames.length === 0);
  const savedValues = useMemo(() => csvExportTemplateToFormValues(template, activeGames), [template, activeGames]);
  const form = useForm<CsvExportTemplateFormValues>({
    resolver: zodResolver(csvExportTemplateFormSchema),
    defaultValues: savedValues,
    values: savedValues,
    resetOptions: { keepDirtyValues: true },
  });
  const { control, getValues, setValue, reset, handleSubmit, formState } = form;
  const [openSheet, setOpenSheet] = useState<"game" | "marketplace" | null>(null);
  const [hasSaved, setHasSaved] = useState(false);
  const gameGuid = useWatch({ control, name: "gameGuid" });
  const marketplaceKey = useWatch({ control, name: "marketplace" });
  const game = (games.data ?? []).find((candidate) => candidate.guid === gameGuid);

  const save = useMutation({
    mutationFn: (values: CsvExportTemplateFormValues) =>
      saveCsvExportTemplate(templateGuid, csvExportTemplateFromFormValues(values, marketplaces.length > 0)),
    onSuccess: (saved) => {
      setHasSaved(true);
      queryClient.setQueryData(templatesOptions.queryKey, saved);
    },
  });

  useEffect(() => {
    if (hasSaved) router.back();
  }, [hasSaved]);

  const changeGame = (nextGameGuid: string) => {
    if (nextGameGuid === gameGuid) return;
    setValue("gameGuid", nextGameGuid, { shouldDirty: true });
    setValue("columns", csvExportColumnsForNewGame(getValues("columns")), { shouldDirty: true });
  };

  return (
    <SettingsPage
      title={t(templateGuid ? "settings.csvExports.dialog.editTitle" : "settings.csvExports.dialog.addTitle")}
      isLoading={!hasLoaded && !templates.isError && !games.isError}
      isLoadError={(!hasLoaded && (templates.isError || games.isError)) || (isMissing && !hasSaved)}
      isRetryingLoad={templates.isFetching || games.isFetching}
      onRetryLoad={() => void Promise.all([templates.refetch(), games.refetch()])}
      isDirty={formState.isDirty}
      isSaveBarVisible={!hasSaved && (formState.isDirty || !templateGuid)}
      isSaving={save.isPending}
      isLeavingWithoutGuard={hasSaved}
      saveError={save.isError}
      saveErrorMessage={errorMessageWithReason(t("settings.csvExports.dialog.saveFailed"), save.error, t)}
      onSave={() => void handleSubmit((values) => save.mutate(values))()}
      onDiscard={() => {
        save.reset();
        reset(savedValues, DISCARD_RESET_OPTIONS);
      }}
      onSaveBarDiscard={
        templateGuid || formState.isDirty
          ? undefined
          : () => router.back()
      }
    >
      <AppText size="sm" tone="secondary">
        {t("settings.csvExports.dialog.description")}
      </AppText>
      <Controller
        control={control}
        name="name"
        render={({ field, fieldState }) => (
          <TextField
            label={t("settings.csvExports.dialog.name")}
            value={field.value}
            onBlur={field.onBlur}
            onChangeText={field.onChange}
            maxLength={CSV_EXPORT_TEMPLATE_NAME_MAX_LENGTH}
            returnKeyType="done"
            error={translateFormErrorMessage(t, fieldState.error?.message)}
          />
        )}
      />
      <SelectField
        label={t("settings.csvExports.dialog.game")}
        value={game?.name ?? template?.gameName ?? null}
        placeholder={t("settings.csvExports.dialog.game")}
        disabled={!!templateGuid}
        onPress={() => setOpenSheet("game")}
      />
      {templateGuid ? <Callout tone="info" title={t("settings.csvExports.dialog.gameLocked")} /> : null}
      {marketplaces.length > 0 ? (
        <>
          <SelectField
            label={t("settings.csvExports.dialog.marketplace")}
            value={marketplaceByKey(marketplaceKey)?.name ?? t("settings.csvExports.dialog.marketplaceNone")}
            placeholder={t("settings.csvExports.dialog.marketplaceNone")}
            onPress={() => setOpenSheet("marketplace")}
          />
          <AppText size="xs" tone="secondary">
            {t("settings.csvExports.dialog.marketplaceDescription")}
          </AppText>
        </>
      ) : null}
      <CsvExportColumnsEditor control={control} game={game} />
      <OptionSheet
        visible={openSheet === "game"}
        title={t("settings.csvExports.dialog.game")}
        options={activeGames.map((candidate) => ({ value: candidate.guid, label: candidate.name }))}
        selected={gameGuid ? [gameGuid] : []}
        onSelect={(value) => {
          setOpenSheet(null);
          changeGame(value);
        }}
        onClose={() => setOpenSheet(null)}
      />
      <OptionSheet
        visible={openSheet === "marketplace"}
        title={t("settings.csvExports.dialog.marketplace")}
        options={[
          { value: NO_EXPORT_MARKETPLACE, label: t("settings.csvExports.dialog.marketplaceNone") },
          ...marketplaces.map((marketplace) => ({ value: marketplace.key, label: marketplace.name })),
        ]}
        selected={[marketplaceKey ?? NO_EXPORT_MARKETPLACE]}
        onSelect={(value) => {
          setOpenSheet(null);
          setValue("marketplace", marketplaceByKey(value)?.key ?? null, { shouldDirty: true });
        }}
        onClose={() => setOpenSheet(null)}
      />
    </SettingsPage>
  );
}
