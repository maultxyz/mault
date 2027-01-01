import { zodResolver } from "@hookform/resolvers/zod";
import {
  applyPickImportOrderNames,
  buildPickImportRequests,
  composeCsvOrders,
  orderImportConditionScale,
  detectSource,
  formValidationMessage,
  isSalesChannel,
  MANAPOOL_MARKETPLACE_KEY,
  parseDecklist,
  PICK_IMPORT_DEFAULT_VALUES,
  PICK_IMPORT_STEPS,
  pickImportSchema,
  salesChannelForOrderSource,
  type FulfilmentOrderInput,
  type OrderLineInput,
  type PickImportFormValues,
  type PickImportStep,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { PageHeader } from "@/components/ui/page-header";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { TextField } from "@/components/ui/text-field";
import { createOrder } from "@/features/business/api/business";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { useBusinessAction } from "@/features/business/api/use-business-action";
import { useSalesChannelsEnabled } from "@/features/business/api/use-sales-channels-enabled";
import { PickImportColumnsStep } from "@/features/business/components/pick-import-columns-step";
import { PickImportReviewStep } from "@/features/business/components/pick-import-review-step";
import { usePickImportColumns } from "@/features/business/lib/use-pick-import-columns";
import { useActiveOrgId } from "@/hooks/use-org";
import { useConditionScale } from "@/hooks/use-condition-grades";
import { useTheme } from "@/hooks/use-theme";
import { COLLECTION_CSV_IMPORT_MIME_TYPES } from "@/lib/constants/collections";
import { SPACING } from "@/lib/constants/theme";

export default function PickImportScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const { channel } = useLocalSearchParams<{ channel?: string }>();
  const presetChannel = isSalesChannel(channel) ? channel : null;
  const access = useQuery(businessAccessQueryOptions(useActiveOrgId()));
  const { announce, refresh } = useBusinessAction();
  const asksForSalesChannel = useSalesChannelsEnabled();
  const [step, setStep] = useState<PickImportStep>("source");
  const [progress, setProgress] = useState<{ index: number; total: number } | null>(null);
  const form = useForm<PickImportFormValues>({
    resolver: zodResolver(pickImportSchema),
    defaultValues: PICK_IMPORT_DEFAULT_VALUES,
  });
  const text = useWatch({ control: form.control, name: "text" });
  const [createMode, pickName, orderNames] = useWatch({
    control: form.control,
    name: ["createMode", "pickName", "orderNames"],
  });
  const columns = usePickImportColumns(text);
  const { table, isTabular, mapping } = columns;
  const conditionScale = useConditionScale();
  const composed = useMemo(
    () =>
      mapping && isTabular
        ? composeCsvOrders(table.rows, mapping, orderImportConditionScale(table.headers, conditionScale))
        : null,
    [mapping, isTabular, table.rows, table.headers, conditionScale],
  );
  const plainListLines = useMemo<OrderLineInput[]>(
    () =>
      isTabular || !text.trim()
        ? []
        : parseDecklist(text).map(({ name, quantity, setCode, collectorNumber, isFoil }) => ({
            name,
            quantity,
            setCode,
            collectorNumber,
            isFoil,
          })),
    [isTabular, text],
  );
  const source = isTabular ? detectSource(table.headers.map((header) => header.toLowerCase())) : "generic";
  const steps = isTabular ? [...PICK_IMPORT_STEPS] : PICK_IMPORT_STEPS.filter((candidate) => candidate !== "columns");
  const stepIndex = steps.indexOf(step);
  const isLastStep = stepIndex === steps.length - 1;
  const canFulfilOrders = !!access.data?.canFulfilOrders && !access.data.isLocked;

  useEffect(() => {
    if (form.getFieldState("salesChannel").isDirty) return;
    form.setValue("salesChannel", presetChannel ?? salesChannelForOrderSource(source));
  }, [source, form, presetChannel]);

  useEffect(() => {
    form.setValue("orderNames", []);
  }, [composed, form]);

  const headingFor = (target: PickImportStep) =>
    t("business.pickImport.stepHeading", {
      current: steps.indexOf(target) + 1,
      total: steps.length,
      title: t(`business.pickImport.headings.${target}`),
    });
  const goTo = (target: PickImportStep) => {
    setStep(target);
    AccessibilityInfo.announceForAccessibility(headingFor(target));
  };

  const pickFile = async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: COLLECTION_CSV_IMPORT_MIME_TYPES,
        copyToCacheDirectory: true,
      });
      if (picked.canceled) return;
      form.setValue("text", await new File(picked.assets[0].uri).text(), { shouldDirty: true });
    } catch {
      announce(t("business.pickImport.source.readFailed"), "destructive");
    }
  };

  const requests: FulfilmentOrderInput[] = mapping
    ? buildPickImportRequests({
        orders: applyPickImportOrderNames(composed?.orders ?? [], orderNames),
        composition: mapping.composition,
        createMode,
        pickName,
        source,
        fallbackName: (index) => t("business.pickImport.importedName", { index: index + 1 }),
        batchName: (count) => t("business.pickImport.batchName", { count }),
      })
    : plainListLines.length > 0
      ? [
          {
            name: pickName.trim() || t("business.pickImport.importedName", { index: 1 }),
            source,
            lines: plainListLines,
          },
        ]
      : [];

  const canGoNext =
    step === "source"
      ? isTabular
        ? mapping !== null
        : plainListLines.length > 0
      : columns.missingFields.length === 0 &&
        columns.missingFieldGroups.length === 0 &&
        (composed?.orders.length ?? 0) > 0;

  const create = form.handleSubmit(async ({ salesChannel }) => {
    if (asksForSalesChannel && !salesChannel) {
      form.setError("salesChannel", { message: formValidationMessage("salesChannelRequired") });
      return;
    }
    let lastGuid: string | null = null;
    let createdCount = 0;
    let skippedCount = 0;
    let failure: string | null = null;
    for (const [index, request] of requests.entries()) {
      setProgress({ index: index + 1, total: requests.length });
      try {
        const created = await createOrder({ ...request, ...(asksForSalesChannel || presetChannel ? { salesChannel } : {}) });
        skippedCount += created.skippedImportedOrderCount ?? 0;
        if (!created.guid) continue;
        lastGuid = created.guid;
        createdCount += 1;
      } catch (error) {
        failure = error instanceof Error ? error.message : t("business.picks.createFailed");
        break;
      }
    }
    setProgress(null);
    await refresh();
    const outcome = [
      createdCount > 0 ? t("business.pickImport.review.created", { count: createdCount }) : null,
      skippedCount > 0 ? t("business.pickImport.review.skippedImportedOrders", { count: skippedCount }) : null,
      failure,
    ].filter(Boolean);
    if (outcome.length > 0) announce(outcome.join(" "), failure ? "destructive" : "success");
    if (!lastGuid) return;
    if (createdCount > 1) router.back();
    else router.replace({ pathname: "/business/order/[guid]", params: { guid: lastGuid } });
  });

  const savedLayout = columns.templates.find((template) => template.guid === columns.layoutId);
  const isListRecognized = isTabular || plainListLines.length > 0;
  const sourceSummary = isTabular
    ? [
        savedLayout
          ? t("business.pickImport.source.savedLayout", { name: savedLayout.name })
          : t(`business.pickImport.source.formats.${source === "tcgplayer" || source === "shopify" ? source : "generic"}`),
        t("business.pickImport.source.rowCount", { count: table.rows.length }),
        t("business.pickImport.source.columnCount", { count: table.headers.length }),
      ].join(" · ")
    : isListRecognized
      ? t("business.pickImport.fallback.decklist", { count: plainListLines.length })
      : t("business.pickImport.fallback.unrecognized");

  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader
        title={t("business.pickImport.title")}
        onBack={() => (stepIndex > 0 ? goTo(steps[stepIndex - 1]) : router.back())}
      />
      <PinnedActionsLayout
        key={step}
        actions={
          isLastStep ? (
            <Button
              size="lg"
              label={
                progress && progress.total > 1
                  ? t("business.pickImport.review.creating", progress)
                  : t("business.pickImport.actions.create", { count: Math.max(requests.length, 1) })
              }
              loading={form.formState.isSubmitting}
              disabled={!canFulfilOrders || requests.length === 0}
              onPress={() => void create()}
            />
          ) : (
            <Button
              size="lg"
              label={t("business.pickImport.actions.next")}
              disabled={!canGoNext}
              onPress={() => goTo(steps[stepIndex + 1])}
            />
          )
        }
      >
        <View style={{ gap: SPACING.xs }}>
          <AppText weight="semibold" accessibilityRole="header">
            {headingFor(step)}
          </AppText>
          <AppText size="sm" tone="secondary">
            {t(`business.pickImport.intros.${step}`)}
          </AppText>
        </View>
        {access.data && !canFulfilOrders ? (
          <Callout
            tone="warning"
            title={access.data.isLocked ? t("business.locked") : t("business.pickImport.noAccess")}
          />
        ) : null}
        {step === "source" ? (
          <>
            {presetChannel === MANAPOOL_MARKETPLACE_KEY ? (
              <Callout tone="info" title={t("business.pickImport.manapoolHint")} />
            ) : null}
            <Button
              size="lg"
              variant="secondary"
              icon="upload"
              label={t("business.pickImport.source.chooseFile")}
              onPress={() => void pickFile()}
            />
            {text.trim() ? <Callout tone={isListRecognized ? "info" : "warning"} title={sourceSummary} /> : null}
            <Controller
              control={form.control}
              name="text"
              render={({ field }) => (
                <TextField
                  label={t("business.pickImport.source.pasteLabel")}
                  placeholder={t("business.pickImport.source.pastePlaceholder")}
                  multiline
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={field.value}
                  onBlur={field.onBlur}
                  onChangeText={field.onChange}
                />
              )}
            />
          </>
        ) : step === "columns" ? (
          <PickImportColumnsStep columns={columns} />
        ) : (
          <PickImportReviewStep
            control={form.control}
            columns={columns}
            composed={composed}
            plainListLines={plainListLines}
            asksForSalesChannel={asksForSalesChannel}
          />
        )}
      </PinnedActionsLayout>
    </View>
  );
}
