import { zodResolver } from "@hookform/resolvers/zod";
import {
  availableLabelSheetTemplateIds,
  buildPriceLabelItems,
  isLabelRoll,
  LABEL_SHEET_TEMPLATES,
  labelPriceFormatter,
  PRICE_LABEL_CARDS_MAX,
  PRICE_LABEL_DEFAULT_VALUES,
  PRICE_LABEL_SOURCES,
  priceLabelOptionsSchema,
  toPriceLabelSource,
  type LabelSheetTemplateId,
  type PriceLabelOptionsFormValues,
  type PriceLabelSource,
} from "@magic-vault/shared";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { NumberTextField } from "@/components/ui/number-text-field";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { SectionHeader } from "@/components/ui/section-header";
import { SectionSkeleton } from "@/components/ui/section-skeleton";
import { SelectField } from "@/components/ui/select-field";
import { SwitchRow } from "@/components/ui/switch-row";
import { useToast } from "@/components/ui/toast-provider";
import { intakeLotsQueryOptions } from "@/features/business/api/business";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { priceLabelCardsQueryOptions } from "@/features/business/api/price-labels";
import { PriceLabelCardRow } from "@/features/business/components/price-label-card-row";
import { PriceLabelCustomPriceSheet } from "@/features/business/components/price-label-custom-price-sheet";
import { buildPriceLabelsHtml } from "@/features/business/lib/price-labels-html";
import { printDocument, shareDocumentAsPdf } from "@/features/business/lib/print-document";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { billingQueryOptions } from "@/features/org/api/billing";
import { storageLocationsQueryOptions } from "@/features/storage/api/storage";
import { useActiveOrgId } from "@/hooks/use-org";
import { PRICE_LABEL_CARD_LIST_PAGE_SIZE, PRICE_LABEL_FILE_NAME } from "@/lib/constants/price-labels";
import { SPACING } from "@/lib/constants/theme";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type {
  PriceLabelSheetKind,
  PriceLabelSourceOption,
  PriceLabelsScreenParams,
} from "@/lib/interfaces/price-labels";
import type { PrintableDocument } from "@/lib/interfaces/printing";
import { privateTitleIcon } from "@/lib/private-title-icon";

export default function PriceLabelsScreen() {
  const params = useLocalSearchParams<PriceLabelsScreenParams>();
  const { t, i18n } = useTranslation();
  const orgId = useActiveOrgId();
  const { showToast } = useToast();
  const access = useQuery(businessAccessQueryOptions(orgId));
  const billing = useQuery(billingQueryOptions(orgId));
  const form = useForm<PriceLabelOptionsFormValues>({
    resolver: zodResolver(priceLabelOptionsSchema),
    defaultValues: {
      ...PRICE_LABEL_DEFAULT_VALUES,
      source: toPriceLabelSource(params.source) ?? PRICE_LABEL_DEFAULT_VALUES.source,
      sourceGuid: params.guid ?? "",
    },
    mode: "onChange",
  });
  const [source, sourceGuid, deselectedScanIds, customPrices, templateId, startPosition, showsPrices, showsBarcodes] =
    useWatch({
      control: form.control,
      name: [
        "source",
        "sourceGuid",
        "deselectedScanIds",
        "customPrices",
        "templateId",
        "startPosition",
        "showsPrices",
        "showsBarcodes",
      ],
    });
  const [openSheet, setOpenSheet] = useState<PriceLabelSheetKind | null>(null);
  const [editingScanId, setEditingScanId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(PRICE_LABEL_CARD_LIST_PAGE_SIZE);
  const [runningAction, setRunningAction] = useState<"print" | "share" | null>(null);

  const collections = useQuery({ ...collectionsQueryOptions(orgId), enabled: !!orgId && source === "collection" });
  const locations = useQuery(storageLocationsQueryOptions(orgId, source === "location"));
  const lots = useInfiniteQuery(intakeLotsQueryOptions(orgId, source === "lot"));
  const cardsQuery = useQuery(priceLabelCardsQueryOptions(orgId, source, sourceGuid));
  const loaded = cardsQuery.data ?? null;

  const formatLabelPrice = useMemo(
    () => labelPriceFormatter(i18n.language, loaded?.currency ?? "USD"),
    [i18n.language, loaded?.currency],
  );
  const items = useMemo(() => buildPriceLabelItems(loaded?.cards ?? [], customPrices), [loaded?.cards, customPrices]);
  const deselected = new Set(deselectedScanIds);
  const selectedItems = items.filter((item) => !deselected.has(item.card.scanId));
  const template = LABEL_SHEET_TEMPLATES[templateId];
  const isRoll = isLabelRoll(template);
  const isLocked = !!access.data?.isLocked;
  const canPrint = selectedItems.length > 0 && form.formState.isValid && !isLocked && runningAction === null;
  const foilLabel = t("cards.foil");
  const editingItem = items.find((item) => item.card.scanId === editingScanId) ?? null;

  const sourceOptions: PriceLabelSourceOption[] =
    source === "collection"
      ? (collections.data ?? []).map((collection) => ({ value: collection.guid, label: collection.name, titleIcon: privateTitleIcon(collection, t) }))
      : source === "location"
        ? (locations.data ?? []).map((location) => ({ value: location.guid, label: location.name, titleIcon: privateTitleIcon(location, t) }))
        : (lots.data?.pages.flatMap((page) => page.items) ?? []).map((lot) => ({
            value: lot.guid,
            label: lot.customerName,
          }));
  const selectedSourceName =
    sourceOptions.find((option) => option.value === sourceGuid)?.label ?? loaded?.sourceName ?? null;
  const templateIds = availableLabelSheetTemplateIds(templateId, billing.data?.featureFlags);

  const clearCardChoices = () => {
    form.setValue("deselectedScanIds", []);
    form.setValue("customPrices", {});
    setVisibleCount(PRICE_LABEL_CARD_LIST_PAGE_SIZE);
  };
  const chooseSource = (value: string) => {
    setOpenSheet(null);
    const nextSource = toPriceLabelSource(value);
    if (!nextSource || nextSource === source) return;
    form.setValue("source", nextSource);
    form.setValue("sourceGuid", "");
    clearCardChoices();
  };
  const chooseSourceItem = (value: string) => {
    setOpenSheet(null);
    if (value === sourceGuid) return;
    form.setValue("sourceGuid", value);
    clearCardChoices();
  };
  const chooseTemplate = (value: string) => {
    setOpenSheet(null);
    const nextTemplateId = templateIds.find((candidate) => candidate === value);
    if (nextTemplateId) form.setValue("templateId", nextTemplateId, { shouldValidate: true });
    if (nextTemplateId && isLabelRoll(LABEL_SHEET_TEMPLATES[nextTemplateId])) {
      form.setValue("startPosition", 1, { shouldValidate: true });
    }
  };
  const toggleCard = (scanId: string) => {
    form.setValue(
      "deselectedScanIds",
      deselected.has(scanId) ? deselectedScanIds.filter((candidate) => candidate !== scanId) : [...deselectedScanIds, scanId],
    );
  };
  const allSelected = items.length > 0 && selectedItems.length === items.length;
  const toggleAll = () =>
    form.setValue("deselectedScanIds", allSelected ? items.map((item) => item.card.scanId) : []);
  const saveCustomPrice = (scanId: string, price: number | null) => {
    setEditingScanId(null);
    const next = { ...customPrices };
    if (price === null) delete next[scanId];
    else next[scanId] = price;
    form.setValue("customPrices", next, { shouldValidate: true });
  };

  const printableDocument = (values: PriceLabelOptionsFormValues): PrintableDocument => {
    const documentTemplate = LABEL_SHEET_TEMPLATES[values.templateId];
    return {
      html: buildPriceLabelsHtml({
        template: documentTemplate,
        items: selectedItems,
        startPosition: values.startPosition,
        showsPrices: values.showsPrices,
        showsBarcodes: values.showsBarcodes,
        formatLabelPrice,
        foilLabel,
        documentTitle: t("business.priceLabels.title"),
        language: i18n.language,
      }),
      pageWidthMm: documentTemplate.pageWidth,
      pageHeightMm: documentTemplate.pageHeight,
      pageMarginMm: 0,
      fileName: PRICE_LABEL_FILE_NAME,
    };
  };
  const run = (action: "print" | "share") =>
    form.handleSubmit(async (values) => {
      setRunningAction(action);
      try {
        const document = printableDocument(values);
        await (action === "print" ? printDocument(document) : shareDocumentAsPdf(document));
      } catch {
        showToast({
          message: t(action === "print" ? "business.priceLabels.printFailed" : "business.priceLabels.shareFailed"),
          tone: "destructive",
        });
      } finally {
        setRunningAction(null);
      }
    })();

  const cardsContent = !sourceGuid ? (
    <EmptyState
      icon="tag"
      title={t("business.priceLabels.empty.pickSourceTitle")}
      description={t("business.priceLabels.empty.pickSourceDescription")}
    />
  ) : cardsQuery.isPending ? (
    <SectionSkeleton>
      <ListSkeleton rows={6} leading="icon" hasSubtitle />
    </SectionSkeleton>
  ) : cardsQuery.isError ? (
    <QueryErrorState error={cardsQuery.error} onRetry={() => void cardsQuery.refetch()} isRetrying={cardsQuery.isFetching} />
  ) : !loaded || loaded.cards.length === 0 ? (
    <EmptyState
      icon="tag"
      title={t("business.priceLabels.empty.noCardsTitle")}
      description={t("business.priceLabels.empty.noCardsDescription")}
    />
  ) : (
    <View style={{ gap: SPACING.sm }}>
      {loaded.total > PRICE_LABEL_CARDS_MAX ? (
        <Callout
          tone="info"
          title={t("business.priceLabels.cards.truncated", { shown: PRICE_LABEL_CARDS_MAX, total: loaded.total })}
        />
      ) : null}
      <SectionHeader
        title={t("business.priceLabels.cards.title")}
        action={
          <Button
            size="sm"
            variant="ghost"
            label={allSelected ? t("business.priceLabels.cards.selectNone") : t("business.priceLabels.cards.selectAll")}
            onPress={toggleAll}
          />
        }
      />
      <AppText size="sm" tone="secondary" accessibilityLiveRegion="polite">
        {t("business.priceLabels.cards.selected", { count: selectedItems.length, total: items.length })}
      </AppText>
      <ListGroup>
        {items.slice(0, visibleCount).map((item) => (
          <PriceLabelCardRow
            key={item.card.scanId}
            item={item}
            isSelected={!deselected.has(item.card.scanId)}
            showsPrices={showsPrices}
            formatLabelPrice={formatLabelPrice}
            foilLabel={foilLabel}
            onToggle={() => toggleCard(item.card.scanId)}
            onEditPrice={() => setEditingScanId(item.card.scanId)}
          />
        ))}
      </ListGroup>
      {items.length > visibleCount ? (
        <Button
          variant="secondary"
          label={t("business.showMore")}
          onPress={() => setVisibleCount((count) => count + PRICE_LABEL_CARD_LIST_PAGE_SIZE)}
        />
      ) : null}
    </View>
  );

  return (
    <Screen
      header={
        <PageHeader
          title={t("business.priceLabels.title")}
          subtitle={t("business.priceLabels.description")}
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
      {isLocked ? <Callout tone="info" title={t("business.locked")} description={t("business.lockedDescription")} /> : null}
      <View style={{ gap: SPACING.md }}>
        <SelectField
          label={t("business.priceLabels.form.source")}
          value={t(`business.priceLabels.sources.${source}`)}
          onPress={() => setOpenSheet("source")}
        />
        <SelectField
          label={t(`business.priceLabels.sourceItems.${source}`)}
          value={selectedSourceName}
          placeholder={t(`business.priceLabels.sourcePlaceholders.${source}`)}
          onPress={() => setOpenSheet("sourceItem")}
        />
      </View>
      {cardsContent}
      <View style={{ gap: SPACING.md }}>
        <SectionHeader title={t("business.priceLabels.setupTitle")} />
        <SelectField
          label={t("business.priceLabels.form.template")}
          value={t(`business.priceLabels.templates.${templateId}`)}
          onPress={() => setOpenSheet("template")}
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
        <Controller
          control={form.control}
          name="showsPrices"
          render={({ field }) => (
            <SwitchRow
              title={t("business.priceLabels.form.showPrices")}
              description={t("business.priceLabels.form.showPricesHint")}
              value={field.value}
              onValueChange={field.onChange}
            />
          )}
        />
        <Controller
          control={form.control}
          name="showsBarcodes"
          render={({ field }) => (
            <SwitchRow
              title={t("business.priceLabels.form.showBarcodes")}
              description={t("business.priceLabels.form.showBarcodesHint")}
              value={field.value}
              onValueChange={field.onChange}
            />
          )}
        />
        {showsPrices ? (
          <AppText size="xs" tone="secondary">
            {t("business.priceLabels.form.sellPriceHint")}
          </AppText>
        ) : null}
        <AppText size="xs" tone="secondary">
          {t(isRoll ? "business.priceLabels.rollPrintTip" : "business.priceLabels.printTip")}
        </AppText>
      </View>
      <OptionSheet
        visible={openSheet === "source"}
        title={t("business.priceLabels.form.source")}
        options={PRICE_LABEL_SOURCES.map((value: PriceLabelSource) => ({
          value,
          label: t(`business.priceLabels.sources.${value}`),
        }))}
        selected={[source]}
        onSelect={chooseSource}
        onClose={() => setOpenSheet(null)}
      />
      <OptionSheet
        visible={openSheet === "sourceItem"}
        title={t(`business.priceLabels.sourceItems.${source}`)}
        options={sourceOptions}
        selected={sourceGuid ? [sourceGuid] : []}
        onSelect={chooseSourceItem}
        onClose={() => setOpenSheet(null)}
        emptyMessage={t(`business.priceLabels.sourceEmpty.${source}`)}
      />
      <OptionSheet
        visible={openSheet === "template"}
        title={t("business.priceLabels.form.template")}
        options={templateIds.map((value: LabelSheetTemplateId) => ({
          value,
          label: t(`business.priceLabels.templates.${value}`),
        }))}
        selected={[templateId]}
        onSelect={chooseTemplate}
        onClose={() => setOpenSheet(null)}
      />
      <PriceLabelCustomPriceSheet
        item={editingItem}
        currency={loaded?.currency ?? "USD"}
        formatLabelPrice={formatLabelPrice}
        onSave={saveCustomPrice}
        onClose={() => setEditingScanId(null)}
      />
    </Screen>
  );
}
