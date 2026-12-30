import { zodResolver } from "@hookform/resolvers/zod";
import {
  availableLabelSheetTemplateIds,
  isLabelRoll,
  LABEL_SHEET_TEMPLATES,
  LETTER_PAGE,
  planBatchDividers,
  STORAGE_LABEL_DEFAULT_VALUES,
  STORAGE_LABEL_SHEET_KINDS,
  storageLabelOptionsSchema,
  type StorageLabelOptionsFormValues,
} from "@magic-vault/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { CheckboxIndicator } from "@/components/ui/checkbox-indicator";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { NumberTextField } from "@/components/ui/number-text-field";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { SectionHeader } from "@/components/ui/section-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SelectField } from "@/components/ui/select-field";
import { SwitchRow } from "@/components/ui/switch-row";
import { TextField } from "@/components/ui/text-field";
import { useToast } from "@/components/ui/toast-provider";
import { printDocument, shareDocumentAsPdf } from "@/features/business/lib/print-document";
import { billingQueryOptions } from "@/features/org/api/billing";
import { ensureStorageLabelLinks, storageLocationsQueryOptions } from "@/features/storage/api/storage";
import { buildBatchDividersHtml, buildStorageLabelsHtml } from "@/features/storage/lib/storage-labels-html";
import { readStorageSelection } from "@/features/storage/lib/storage-selection-store";
import { useActiveOrgId } from "@/hooks/use-org";
import { WEB_URL } from "@/lib/constants/config";
import { STORAGE_LABEL_LIST_PAGE_SIZE, STORAGE_LABELS_FILE_NAME } from "@/lib/constants/storage";
import { SPACING } from "@/lib/constants/theme";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type { PrintableDocument } from "@/lib/interfaces/printing";

export default function StorageLabelsScreen() {
  const { t, i18n } = useTranslation();
  const orgId = useActiveOrgId();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const billing = useQuery(billingQueryOptions(orgId));
  const canUseStorage = !!billing.data && billing.data.storage !== false;
  const locationsQuery = useQuery(storageLocationsQueryOptions(orgId, canUseStorage));
  const locations = locationsQuery.data ?? [];
  const form = useForm<StorageLabelOptionsFormValues>({
    resolver: zodResolver(storageLabelOptionsSchema),
    defaultValues: { ...STORAGE_LABEL_DEFAULT_VALUES, locationGuids: readStorageSelection() },
    mode: "onChange",
  });
  const [sheetKind, locationGuids, customDividerText, templateId] = useWatch({
    control: form.control,
    name: ["sheetKind", "locationGuids", "customDividerText", "templateId"],
  });
  const [initiallySelectedGuids] = useState(() => new Set(readStorageSelection()));
  const [isChoosingTemplate, setIsChoosingTemplate] = useState(false);
  const [visibleCount, setVisibleCount] = useState(STORAGE_LABEL_LIST_PAGE_SIZE);
  const [runningAction, setRunningAction] = useState<"print" | "share" | null>(null);
  const printsBatchDividers = sheetKind === "batchDividers";
  const selectedGuids = new Set(locationGuids);
  const selectedLocations = locations.filter((location) => selectedGuids.has(location.guid));
  const selectedFirst = [
    ...locations.filter((location) => initiallySelectedGuids.has(location.guid)),
    ...locations.filter((location) => !initiallySelectedGuids.has(location.guid)),
  ];
  const allSelected = locations.length > 0 && selectedLocations.length === locations.length;
  const templateIds = availableLabelSheetTemplateIds(templateId, billing.data?.featureFlags);
  const isRoll = isLabelRoll(LABEL_SHEET_TEMPLATES[templateId]);
  const dividerPlan = planBatchDividers(selectedLocations, customDividerText);
  const { skippedLocationNames } = dividerPlan;
  const { isValid } = form.formState;
  const canPrint =
    runningAction === null &&
    (printsBatchDividers
      ? dividerPlan.dividers.length > 0
      : selectedLocations.length > 0 && isValid);

  const selectLocations = (guids: ReadonlySet<string>) =>
    form.setValue(
      "locationGuids",
      locations.map((location) => location.guid).filter((guid) => guids.has(guid)),
      { shouldValidate: true },
    );
  const toggleLocation = (guid: string) => {
    const next = new Set(selectedGuids);
    if (!next.delete(guid)) next.add(guid);
    selectLocations(next);
  };

  const locationsWithLabelLinks = async () => {
    if (selectedLocations.every((location) => location.labelShortUrl)) return selectedLocations;
    const labelLinks = await ensureStorageLabelLinks(selectedLocations.map((location) => location.guid));
    const labelShortUrlByGuid = new Map(labelLinks.map((labelLink) => [labelLink.guid, labelLink.labelShortUrl]));
    void queryClient.invalidateQueries({ queryKey: ["storage-locations"] });
    return selectedLocations.map((location) => ({
      ...location,
      labelShortUrl: labelShortUrlByGuid.get(location.guid) ?? location.labelShortUrl,
    }));
  };
  const printableDocument = async (values: StorageLabelOptionsFormValues): Promise<PrintableDocument> => {
    const documentTitle = t("storage.labels.title");
    const template = LABEL_SHEET_TEMPLATES[values.templateId];
    const page = printsBatchDividers ? LETTER_PAGE : template;
    const html = printsBatchDividers
      ? buildBatchDividersHtml({
          dividers: dividerPlan.dividers,
          showsLocationName: values.showsDividerLocationName,
          textLabels: {
            batchTitle: (batch) => t("storage.labels.dividers.batchTitle", { batch }),
            slotRange: (first, last) => t("storage.labels.dividers.slotRange", { first, last }),
          },
          documentTitle,
          language: i18n.language,
        })
      : buildStorageLabelsHtml({
          template,
          locations: await locationsWithLabelLinks(),
          startPosition: values.startPosition,
          orgId: orgId ?? "",
          webOrigin: WEB_URL,
          documentTitle,
          language: i18n.language,
        });
    return {
      html,
      pageWidthMm: page.pageWidth,
      pageHeightMm: page.pageHeight,
      pageMarginMm: 0,
      fileName: STORAGE_LABELS_FILE_NAME,
    };
  };
  const run = async (action: "print" | "share") => {
    setRunningAction(action);
    try {
      const printable = await printableDocument(form.getValues());
      await (action === "print" ? printDocument(printable) : shareDocumentAsPdf(printable));
    } catch {
      showToast({
        message: t(action === "print" ? "business.priceLabels.printFailed" : "business.priceLabels.shareFailed"),
        tone: "destructive",
      });
    } finally {
      setRunningAction(null);
    }
  };

  const locationsContent = locationsQuery.isError ? (
    <QueryErrorState
      error={locationsQuery.error}
      onRetry={() => void locationsQuery.refetch()}
      isRetrying={locationsQuery.isFetching}
    />
  ) : locationsQuery.isPending ? (
    <ListSkeleton rows={6} />
  ) : locations.length === 0 ? (
    <EmptyState icon="storage" title={t("storage.emptyTitle")} description={t("storage.emptyDescription")} />
  ) : (
    <View style={{ gap: SPACING.sm }}>
      <SectionHeader
        title={t("storage.title")}
        action={
          <Button
            size="sm"
            variant="ghost"
            label={t(allSelected ? "storage.labels.selectNone" : "storage.labels.selectAll")}
            onPress={() => selectLocations(new Set(allSelected ? [] : locations.map((location) => location.guid)))}
          />
        }
      />
      <AppText size="sm" tone="secondary" accessibilityLiveRegion="polite">
        {t("storage.labels.locations", { count: selectedLocations.length })}
      </AppText>
      <ListGroup>
        {selectedFirst.slice(0, visibleCount).map((location) => {
          const isSelected = selectedGuids.has(location.guid);
          return (
            <ListRow
              key={location.guid}
              title={location.name}
              checked={isSelected}
              leading={<CheckboxIndicator checked={isSelected} />}
              onPress={() => toggleLocation(location.guid)}
            />
          );
        })}
      </ListGroup>
      {locations.length > visibleCount ? (
        <Button
          variant="secondary"
          label={t("business.showMore")}
          onPress={() => setVisibleCount((count) => count + STORAGE_LABEL_LIST_PAGE_SIZE)}
        />
      ) : null}
    </View>
  );

  return (
    <Screen
      header={
        <PageHeader
          title={t("storage.labels.title")}
          subtitle={t("storage.labels.description")}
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
      <View style={{ gap: SPACING.md }}>
        <SectionHeader title={t("storage.labels.kindLabel")} />
        <SegmentedControl
          options={STORAGE_LABEL_SHEET_KINDS.map((value) => ({ value, label: t(`storage.labels.kinds.${value}`) }))}
          value={sheetKind}
          onChange={(value) => form.setValue("sheetKind", value)}
        />
        {printsBatchDividers ? (
          <>
            <AppText size="sm" tone="secondary">
              {t("storage.labels.dividers.formDescription")}
            </AppText>
            <Controller
              control={form.control}
              name="customDividerText"
              render={({ field }) => (
                <View style={{ gap: SPACING.xs }}>
                  <TextField
                    label={t("storage.labels.dividers.customLabel")}
                    placeholder={t("storage.labels.dividers.customPlaceholder")}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    multiline
                  />
                  <AppText size="xs" tone="secondary">
                    {t("storage.labels.dividers.customDescription")}
                  </AppText>
                </View>
              )}
            />
            <Controller
              control={form.control}
              name="showsDividerLocationName"
              render={({ field }) => (
                <SwitchRow
                  title={t("storage.labels.dividers.showLocationName")}
                  value={field.value}
                  onValueChange={field.onChange}
                />
              )}
            />
          </>
        ) : (
          <>
            <SelectField
              label={t("business.priceLabels.form.template")}
              placeholder={t("business.priceLabels.form.template")}
              value={t(`business.priceLabels.templates.${templateId}`)}
              onPress={() => setIsChoosingTemplate(true)}
            />
            {isRoll ? null : (
              <Controller
                control={form.control}
                name="startPosition"
                render={({ field, fieldState }) => (
                  <View style={{ gap: SPACING.xs }}>
                    <NumberTextField
                      label={t("business.priceLabels.form.startPosition")}
                      value={field.value}
                      onChange={(value) => field.onChange(value ?? Number.NaN)}
                      onBlur={field.onBlur}
                      error={translateFormErrorMessage(t, fieldState.error?.message)}
                    />
                    <AppText size="xs" tone="secondary">
                      {t("business.priceLabels.form.startPositionHint")}
                    </AppText>
                  </View>
                )}
              />
            )}
          </>
        )}
        <AppText size="xs" tone="secondary">
          {t(
            printsBatchDividers
              ? "storage.labels.dividers.printTip"
              : isRoll
                ? "business.priceLabels.rollPrintTip"
                : "business.priceLabels.printTip",
          )}
        </AppText>
      </View>
      {printsBatchDividers && skippedLocationNames.length > 0 ? (
        <Callout
          tone="info"
          title={t("storage.labels.dividers.skipped", {
            count: skippedLocationNames.length,
            names: skippedLocationNames.join(", "),
          })}
        />
      ) : null}
      {printsBatchDividers && dividerPlan.totalDividers > dividerPlan.dividers.length ? (
        <Callout
          tone="info"
          title={t("storage.labels.dividers.truncated", {
            shown: dividerPlan.dividers.length,
            total: dividerPlan.totalDividers,
          })}
        />
      ) : null}
      {locationsContent}
      <OptionSheet
        visible={isChoosingTemplate}
        title={t("business.priceLabels.form.template")}
        options={templateIds.map((value) => ({
          value,
          label: t(`business.priceLabels.templates.${value}`),
        }))}
        selected={[templateId]}
        onSelect={(value) => {
          setIsChoosingTemplate(false);
          const nextTemplateId = templateIds.find((candidate) => candidate === value);
          if (!nextTemplateId) return;
          form.setValue("templateId", nextTemplateId, { shouldValidate: true });
          if (isLabelRoll(LABEL_SHEET_TEMPLATES[nextTemplateId])) {
            form.setValue("startPosition", STORAGE_LABEL_DEFAULT_VALUES.startPosition, { shouldValidate: true });
          }
        }}
        onClose={() => setIsChoosingTemplate(false)}
      />
    </Screen>
  );
}
