import { zodResolver } from "@hookform/resolvers/zod";
import {
  CONTROL_CARD_DEFAULT_VALUES,
  CONTROL_CARD_SHEET_LAYOUT,
  CONTROL_CARD_STYLES,
  CONTROL_CARD_TITLE_MAX_LENGTH,
  CONTROL_CARD_UNCHANGED,
  controlCardSchema,
  encodeScannerControlCode,
  formValidationMessage,
  hasScannerControlChanges,
  listScannerControlActions,
  pickControlCardIllustration,
  toScannerControlCommand,
  type ControlCardFormValues,
} from "@magic-vault/shared";
import { randomUUID } from "expo-crypto";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { SectionHeader } from "@/components/ui/section-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SelectField } from "@/components/ui/select-field";
import { Surface } from "@/components/ui/surface";
import { SwitchRow } from "@/components/ui/switch-row";
import { TextField } from "@/components/ui/text-field";
import { useToast } from "@/components/ui/toast-provider";
import { printDocument, shareDocumentAsPdf } from "@/features/business/lib/print-document";
import { loadControlCardImages } from "@/features/control-cards/api/control-card-images";
import { useControlCardOptions } from "@/features/control-cards/api/use-control-card-options";
import { buildControlCardsHtml } from "@/features/control-cards/lib/control-cards-html";
import {
  CONTROL_CARD_GAME_FIELDS,
  CONTROL_CARD_MAX_VISIBLE_SETS,
  CONTROL_CARD_OPTION_FIELD_LABEL_KEYS,
  CONTROL_CARD_OPTION_FIELDS,
  CONTROL_CARDS_FILE_NAME,
} from "@/lib/constants/control-cards";
import { SPACING } from "@/lib/constants/theme";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type { ControlCardEntry, ControlCardOptionFieldName } from "@/lib/interfaces/control-cards";

export default function ControlCardsScreen() {
  const { t, i18n } = useTranslation();
  const { showToast } = useToast();
  const { preset: prefilledPresetGuid } = useLocalSearchParams<{ preset?: string }>();
  const [entries, setEntries] = useState<ControlCardEntry[]>([]);
  const [openField, setOpenField] = useState<ControlCardOptionFieldName | null>(null);
  const [runningAction, setRunningAction] = useState<"print" | "share" | null>(null);
  const form = useForm<ControlCardFormValues>({
    resolver: zodResolver(controlCardSchema),
    defaultValues: CONTROL_CARD_DEFAULT_VALUES,
  });
  const values = useWatch({ control: form.control, compute: (current: ControlCardFormValues) => current });
  const { options, names, isLoading, failedQuery, presets } = useControlCardOptions(values.collectionGuid);
  const rootError = translateFormErrorMessage(t, form.formState.errors.root?.message);
  const prefilledPreset = presets.find((preset) => preset.guid === prefilledPresetGuid);
  const hasPrefilled = useRef(false);

  useEffect(() => {
    if (hasPrefilled.current || !prefilledPreset) return;
    hasPrefilled.current = true;
    if (!options.presetGuid.some((option) => option.value === prefilledPreset.guid)) return;
    form.reset({
      ...CONTROL_CARD_DEFAULT_VALUES,
      title: prefilledPreset.name.slice(0, CONTROL_CARD_TITLE_MAX_LENGTH),
      presetGuid: prefilledPreset.guid,
    });
  }, [form, options.presetGuid, prefilledPreset]);

  const selectOption = (field: ControlCardOptionFieldName, value: string) => {
    form.setValue(field, value as never);
    if (field === "collectionGuid") {
      for (const gameField of CONTROL_CARD_GAME_FIELDS) form.setValue(gameField, CONTROL_CARD_UNCHANGED);
    }
    form.clearErrors("root");
    setOpenField(null);
  };

  const addCard = form.handleSubmit((submitted) => {
    const command = toScannerControlCommand(submitted);
    if (!hasScannerControlChanges(command)) {
      form.setError("root", { message: formValidationMessage("controlCardActionRequired") });
      return;
    }
    const actions = listScannerControlActions(command, names);
    const actionLines = actions.map((action) => t(`scan.controlCards.actions.${action.key}`, action.values));
    const title = submitted.title || t("controlCards.tile.defaultTitle");
    setEntries((previous) => [
      ...previous,
      {
        id: randomUUID(),
        title,
        actionLines,
        controlCodeText: encodeScannerControlCode(command),
        face:
          submitted.style === "plain"
            ? { kind: "plain", title, actionLines }
            : pickControlCardIllustration(command, actions, submitted.title, (key, translationValues) =>
                t(`controlCards.${key}`, translationValues),
              ),
      },
    ]);
    form.reset({ ...CONTROL_CARD_DEFAULT_VALUES, style: submitted.style });
    showToast({ message: t("controlCards.added"), tone: "success" });
  });

  const run = async (action: "print" | "share") => {
    setRunningAction(action);
    try {
      const document = {
        html: buildControlCardsHtml({
          entries,
          imageDataUris: await loadControlCardImages(entries),
          documentTitle: t("controlCards.page.title"),
          language: i18n.language,
        }),
        pageWidthMm: CONTROL_CARD_SHEET_LAYOUT.pageWidth,
        pageHeightMm: CONTROL_CARD_SHEET_LAYOUT.pageHeight,
        pageMarginMm: 0,
        fileName: CONTROL_CARDS_FILE_NAME,
      };
      await (action === "print" ? printDocument(document) : shareDocumentAsPdf(document));
    } catch {
      showToast({
        message: t(action === "print" ? "business.priceLabels.printFailed" : "business.priceLabels.shareFailed"),
        tone: "destructive",
      });
    } finally {
      setRunningAction(null);
    }
  };
  const canPrint = entries.length > 0 && runningAction === null;

  return (
    <Screen
      header={
        <PageHeader
          title={t("controlCards.page.title")}
          subtitle={t("controlCards.page.subtitle")}
          onBack={() => router.back()}
        />
      }
      footer={
        <View style={{ flexDirection: "row", gap: SPACING.sm }}>
          <Button
            size="lg"
            variant="secondary"
            icon="share"
            label={t("business.priceLabels.sharePdf")}
            loading={runningAction === "share"}
            disabled={!canPrint}
            style={{ flex: 1 }}
            onPress={() => void run("share")}
          />
          <Button
            size="lg"
            icon="printer"
            label={t("business.priceLabels.print")}
            loading={runningAction === "print"}
            disabled={!canPrint}
            style={{ flex: 1 }}
            onPress={() => void run("print")}
          />
        </View>
      }
    >
      <AppText tone="secondary">{t("controlCards.page.description")}</AppText>
      {failedQuery ? (
        <QueryErrorState
          error={failedQuery.error}
          onRetry={() => void failedQuery.refetch()}
          isRetrying={failedQuery.isFetching}
        />
      ) : isLoading ? (
        <ListSkeleton rows={6} />
      ) : (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader title={t("controlCards.form.title")} />
          <Surface style={{ gap: SPACING.md }}>
            <AppText size="sm" tone="secondary">
              {t("controlCards.form.description")}
            </AppText>
            {CONTROL_CARD_OPTION_FIELDS.map((field) => (
              <SelectField
                key={field}
                label={t(CONTROL_CARD_OPTION_FIELD_LABEL_KEYS[field])}
                value={options[field].find((option) => option.value === values[field])?.label ?? values[field]}
                placeholder={t("controlCards.form.unchanged")}
                onPress={() => setOpenField(field)}
              />
            ))}
            <Controller
              control={form.control}
              name="pauseScanner"
              render={({ field }) => (
                <SwitchRow title={t("controlCards.form.pauseScanner")} value={field.value} onValueChange={field.onChange} />
              )}
            />
            <Controller
              control={form.control}
              name="endBatch"
              render={({ field }) => (
                <SwitchRow title={t("controlCards.form.endBatch")} value={field.value} onValueChange={field.onChange} />
              )}
            />
            <Controller
              control={form.control}
              name="title"
              render={({ field, fieldState }) => (
                <TextField
                  label={t("controlCards.form.cardTitle")}
                  placeholder={t("controlCards.form.cardTitlePlaceholder")}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  maxLength={CONTROL_CARD_TITLE_MAX_LENGTH}
                  error={translateFormErrorMessage(t, fieldState.error?.message)}
                />
              )}
            />
            <View style={{ gap: SPACING.xs }}>
              <AppText size="xs" weight="medium">
                {t("controlCards.form.style")}
              </AppText>
              <SegmentedControl
                options={CONTROL_CARD_STYLES.map((value) => ({ value, label: t(`controlCards.form.styles.${value}`) }))}
                value={values.style}
                onChange={(style) => form.setValue("style", style)}
              />
            </View>
            {rootError ? (
              <AppText size="sm" tone="destructive" accessibilityLiveRegion="assertive">
                {rootError}
              </AppText>
            ) : null}
            <Button variant="secondary" icon="plus" label={t("controlCards.form.add")} onPress={() => void addCard()} />
          </Surface>
        </View>
      )}
      <View style={{ gap: SPACING.sm }}>
        <SectionHeader title={t("controlCards.sheet.title", { count: entries.length })} />
        {entries.length === 0 ? (
          <EmptyState
            icon="printer"
            title={t("controlCards.sheet.emptyTitle")}
            description={t("controlCards.sheet.emptyDescription")}
          />
        ) : (
          <>
            <ListGroup>
              {entries.map((entry) => (
                <ListRow
                  key={entry.id}
                  title={entry.title}
                  subtitle={entry.actionLines.join(", ")}
                  subtitleNumberOfLines={0}
                  right={
                    <IconButton
                      icon="close"
                      accessibilityLabel={t("controlCards.tile.remove", { name: entry.title })}
                      onPress={() => setEntries((previous) => previous.filter(({ id }) => id !== entry.id))}
                    />
                  }
                />
              ))}
            </ListGroup>
            <Callout title={t("controlCards.page.printTipTitle")} description={t("controlCards.page.printTip")} />
          </>
        )}
      </View>
      <OptionSheet
        visible={openField !== null}
        title={openField ? t(CONTROL_CARD_OPTION_FIELD_LABEL_KEYS[openField]) : ""}
        options={openField ? options[openField] : []}
        selected={openField ? [values[openField]] : []}
        searchPlaceholder={openField === "forcedSetCode" ? t("controlCards.form.searchSets") : undefined}
        maxVisibleOptions={openField === "forcedSetCode" ? CONTROL_CARD_MAX_VISIBLE_SETS : undefined}
        onSelect={(value) => openField && selectOption(openField, value)}
        onClose={() => setOpenField(null)}
      />
    </Screen>
  );
}
