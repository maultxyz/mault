import { Callout } from "@/components/callout";
import { BusinessTour } from "@/features/business/components/business-tour";
import { BUSINESS_LABELS_TOUR } from "@/features/business/lib/business-tours";
import { EmptyState } from "@/components/empty-state";
import {
  LabelPreviewPanel,
  LabelPrintLayout,
} from "@/components/label-print-layout";
import { LabelSheetPreviewSkeleton } from "@/components/label-print-skeletons";
import { ListSkeleton } from "@/components/list-skeleton";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { SkeletonStatus } from "@/components/skeleton-status";
import { TableSkeleton } from "@/components/table-skeleton";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrg } from "@/features/companies/api/use-organization";
import { priceLabelCardsQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { BusinessUpgradeCallout } from "@/features/business/components/business-upgrade-callout";
import { BusinessOverviewBackButton } from "@/features/business/components/business-overview-back-button";
import { BusinessPageHeader } from "@/features/business/components/business-page-header";
import { PriceLabelCardList } from "@/features/business/components/price-label-card-list";
import { PriceLabelSetup } from "@/features/business/components/price-label-setup";
import { PriceLabelSourceFields } from "@/features/business/components/price-label-source-fields";
import { PriceLabelSheet } from "@/features/business/components/price-label-sheet";
import { LabelPrintRoot } from "@/components/label-print-root";
import { isLabelRoll, labelSheetPageCount, labelSheetPrintPageStyle } from "@/lib/label-sheet";
import { PosExportMenu } from "@/features/business/components/pos-export-menu";
import {
  buildPriceLabelItems,
  labelPriceFormatter,
  toPriceLabelSource,
} from "@/features/business/lib/price-labels";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { useLabelSheetPreview } from "@/hooks/use-label-sheet-preview";
import { useLabelSheetPrinting } from "@/hooks/use-label-sheet-printing";
import {
  LABEL_SHEET_TEMPLATES,
} from "@/lib/constants/label-sheets";
import {
  MOBILE_CIRCLE_BUTTON_CLASS,
  MOBILE_NAV_SCROLL_PADDING_CLASS,
} from "@/lib/constants/nav";
import {
  PRICE_LABEL_DEFAULT_VALUES,
  PRICE_LABEL_SOURCE_GUID_PARAM,
  PRICE_LABEL_SOURCE_PARAM,
} from "@/lib/constants/price-labels";
import {
  PRICE_LABEL_CARD_SKELETON_COLUMNS,
  PRICE_LABEL_CARD_SKELETON_ROWS,
} from "@/lib/constants/skeletons";
import type { PriceLabelsViewProps } from "@/lib/interfaces/price-labels";
import { cn } from "@/lib/utils";
import {
  priceLabelOptionsSchema,
  type PriceLabelOptionsFormValues,
} from "@/schemas/price-labels.schema";
import { PRICE_LABEL_CARDS_MAX } from "@magic-vault/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconInfoCircle, IconPrinter, IconTag } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

function PriceLabelsView({ orgId }: PriceLabelsViewProps) {
  const { t, i18n } = useTranslation("business");
  const { t: tCommon } = useTranslation("common");
  const isMobile = useIsMobile();
  const { access } = useBusinessAccess();
  const [searchParams] = useSearchParams();
  const form = useForm<PriceLabelOptionsFormValues>({
    resolver: zodResolver(priceLabelOptionsSchema),
    defaultValues: {
      ...PRICE_LABEL_DEFAULT_VALUES,
      source:
        toPriceLabelSource(searchParams.get(PRICE_LABEL_SOURCE_PARAM)) ??
        PRICE_LABEL_DEFAULT_VALUES.source,
      sourceGuid: searchParams.get(PRICE_LABEL_SOURCE_GUID_PARAM) ?? "",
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
  const cardsQuery = useQuery(
    priceLabelCardsQueryOptions(orgId, source, sourceGuid || null),
  );
  const loaded = cardsQuery.data ?? null;
  const formatLabelPrice = useMemo(
    () => labelPriceFormatter(i18n.language, loaded?.currency ?? "USD"),
    [i18n.language, loaded?.currency],
  );
  const items = buildPriceLabelItems(loaded?.cards ?? [], customPrices);
  const deselected = new Set(deselectedScanIds);
  const selectedItems = items.filter((item) => !deselected.has(item.card.scanId));
  const template = LABEL_SHEET_TEMPLATES[templateId];
  const canPrint = selectedItems.length > 0 && form.formState.isValid && !access?.isLocked;
  const preview = useLabelSheetPreview(
    labelSheetPageCount(template, selectedItems.length, startPosition),
    isLabelRoll(template),
  );
  const { rendersAllSheets, printAllSheets } = useLabelSheetPrinting();
  const sheetProps = {
    template,
    items: selectedItems,
    startPosition,
    formatLabelPrice,
    showsPrices,
    showsBarcodes,
  };
  const posExportMenu = (
    <PosExportMenu
      disabled={!canPrint}
      request={{ source, sourceGuid, deselectedScanIds, customPrices }}
      items={selectedItems}
    />
  );
  const printButton = (
    <Button data-tour="labels-print" disabled={!canPrint} onClick={printAllSheets}>
      <IconPrinter />
      {tCommon("labelSheets.print")}
    </Button>
  );

  const cardsContent = !sourceGuid ? (
    <EmptyState
      size="compact"
      icon={IconTag}
      title={t("priceLabels.empty.pickSourceTitle")}
      description={t("priceLabels.empty.pickSourceDescription")}
    />
  ) : cardsQuery.isPending ? (
    <SkeletonStatus className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-1.5">
        <Skeleton className="h-3.5 w-32" />
        <Skeleton className="h-10 w-20 rounded-lg md:h-7" />
      </div>
      <TableSkeleton
        columns={PRICE_LABEL_CARD_SKELETON_COLUMNS}
        rows={PRICE_LABEL_CARD_SKELETON_ROWS}
        rowClassName="min-h-9"
      />
    </SkeletonStatus>
  ) : cardsQuery.isError ? (
    <LoadErrorCallout message={t("errors.loadFailed")} onRetry={() => void cardsQuery.refetch()} />
  ) : !loaded || loaded.cards.length === 0 ? (
    <EmptyState
      size="compact"
      icon={IconTag}
      title={t("priceLabels.empty.noCardsTitle")}
      description={t("priceLabels.empty.noCardsDescription")}
    />
  ) : (
    <>
      {loaded.total > PRICE_LABEL_CARDS_MAX && (
        <Callout icon={IconInfoCircle}>
          {t("priceLabels.cards.truncated", {
            shown: PRICE_LABEL_CARDS_MAX,
            total: loaded.total,
          })}
        </Callout>
      )}
      <PriceLabelCardList
        form={form}
        items={items}
        formatLabelPrice={formatLabelPrice}
        showsPrices={showsPrices}
      />
    </>
  );
  const selection = (
    <section aria-labelledby="price-label-cards-heading" className="flex flex-col gap-3">
      <h2 id="price-label-cards-heading" className="text-sm font-medium">
        {t("priceLabels.form.cardsTitle")}
      </h2>
      {access?.isLocked && <BusinessUpgradeCallout />}
      <PriceLabelSourceFields form={form} orgId={orgId} loadedSourceName={loaded?.sourceName ?? null} />
      {cardsContent}
    </section>
  );
  const previewContent = !!sourceGuid && cardsQuery.isPending ? (
    <LabelSheetPreviewSkeleton />
  ) : selectedItems.length > 0 ? (
    <PriceLabelSheet {...sheetProps} visiblePages={preview.visiblePages} />
  ) : (
    <EmptyState
      size="compact"
      icon={IconPrinter}
      title={t("priceLabels.empty.noneSelectedTitle")}
      description={t("priceLabels.empty.noneSelectedDescription")}
    />
  );
  const layout = (
    <LabelPrintLayout
      selection={selection}
      setup={<PriceLabelSetup form={form} />}
      preview={
        <LabelPreviewPanel preview={selectedItems.length > 0 ? preview : undefined}>
          {previewContent}
        </LabelPreviewPanel>
      }
    />
  );
  const printPortal = (
    <LabelPrintRoot>
      {rendersAllSheets && selectedItems.length > 0 && <PriceLabelSheet {...sheetProps} />}
    </LabelPrintRoot>
  );

  if (isMobile) {
    return (
      <div className="relative flex min-h-0 flex-1 flex-col">
        <style>{labelSheetPrintPageStyle(template)}</style>
        <MobilePageHeader
          title={t("priceLabels.title")}
          subtitle={t("priceLabels.description")}
          actions={
            <BusinessTour tour={BUSINESS_LABELS_TOUR} className={MOBILE_CIRCLE_BUTTON_CLASS} />
          }
        >
          <div className="flex gap-1.5">
            {posExportMenu}
            {printButton}
          </div>
        </MobilePageHeader>
        <div className={cn("min-h-0 flex-1 overflow-y-auto", MOBILE_NAV_SCROLL_PADDING_CLASS)}>
          <div className="flex flex-col gap-4 p-4">
            <BusinessOverviewBackButton />
            {layout}
          </div>
        </div>
        {printPortal}
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <style>{labelSheetPrintPageStyle(template)}</style>
      <BusinessPageHeader
        view="labels"
        description={t("priceLabels.description")}
        actions={
          <>
            <BusinessTour tour={BUSINESS_LABELS_TOUR} />
            {posExportMenu}
            {printButton}
          </>
        }
      />
      {layout}
      {printPortal}
    </div>
  );
}

export default function PriceLabelsPage() {
  const { activeOrg } = useOrg();
  if (!activeOrg) return <ListSkeleton />;
  return <PriceLabelsView key={activeOrg.id} orgId={activeOrg.id} />;
}
