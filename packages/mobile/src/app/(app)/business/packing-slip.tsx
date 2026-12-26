import { buildPackingSlips, type PackingSlipPrintOptions } from "@magic-vault/shared";
import { useQueries, useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { SwitchRow } from "@/components/ui/switch-row";
import { useToast } from "@/components/ui/toast-provider";
import { orderQueryOptions } from "@/features/business/api/business";
import { PICK_WALK_ORDERS_SEPARATOR } from "@/lib/constants/business";
import { shopPhotoQueryOptions } from "@/features/business/api/shop-catalogs";
import {
  readPackingSlipPrintOptions,
  savePackingSlipPrintOptions,
} from "@/features/business/lib/packing-slip-print-options";
import { buildPackingSlipsHtml } from "@/features/business/lib/packing-slips-html";
import { printDocument, shareDocumentAsPdf } from "@/features/business/lib/print-document";
import { useActiveOrg } from "@/hooks/use-org";
import { usePricing } from "@/hooks/use-pricing";
import { useTheme } from "@/hooks/use-theme";
import { formatDateTime } from "@/lib/dates";
import { FONT_SIZE, SPACING } from "@/lib/constants/theme";
import {
  PACKING_SLIP_FILE_NAME_PREFIX,
  PACKING_SLIP_PAGE,
  PACKING_SLIP_PAGE_MARGIN_MM,
} from "@/lib/constants/packing-slips";
import type { PrintableDocument } from "@/lib/interfaces/printing";

export default function PackingSlipScreen() {
  const { guid } = useLocalSearchParams<{ guid: string }>();
  const { t, i18n } = useTranslation();
  const colors = useTheme();
  const { showToast } = useToast();
  const activeOrg = useActiveOrg();
  const { format } = usePricing();
  const orderQueries = useQueries({
    queries: guid.split(PICK_WALK_ORDERS_SEPARATOR).map((orderGuid) => orderQueryOptions(orderGuid)),
  });
  const orders = orderQueries.flatMap((query) => (query.data ? [query.data] : []));
  const failedOrder = orderQueries.find((query) => query.isError);
  const isLoadingOrders = orderQueries.some((query) => query.isPending);
  const ordersLabel =
    orderQueries.length === 1
      ? (orders[0]?.name ?? null)
      : t("business.picks.bulk.selected", { count: orderQueries.length });
  const shopPhoto = useQuery(shopPhotoQueryOptions(activeOrg?.id ?? null, true));
  const [options, setOptions] = useState<PackingSlipPrintOptions>(readPackingSlipPrintOptions);
  const [runningAction, setRunningAction] = useState<"print" | "share" | null>(null);
  const slips = orders.flatMap(buildPackingSlips);
  const canPrint = slips.length > 0 && !isLoadingOrders && !failedOrder && !shopPhoto.isPending && runningAction === null;

  const changeOption = (key: keyof PackingSlipPrintOptions, value: boolean) => {
    const next = { ...options, [key]: value };
    setOptions(next);
    savePackingSlipPrintOptions(next);
  };

  const printableDocument = (): PrintableDocument => ({
    html: buildPackingSlipsHtml({
      slips,
      shopName: activeOrg?.name ?? t("business.packingSlips.title"),
      logoUrl: shopPhoto.data?.url ?? null,
      showsPrices: options.showsPrices,
      showsImages: options.showsImages,
      formatPrice: format,
      formatDate: (value) => formatDateTime(value, i18n.language),
      language: i18n.language,
      strings: {
        documentTitle: `${t("business.packingSlips.pageTitle")} ${ordersLabel ?? ""}`.trim(),
        title: t("business.packingSlips.title"),
        orderRef: (orderRef) => t("business.packingSlips.orderRef", { order: orderRef }),
        quantity: t("business.packingSlips.quantity"),
        image: t("business.packingSlips.image"),
        card: t("business.packingSlips.card"),
        set: t("business.packingSlips.set"),
        condition: t("business.packingSlips.condition"),
        unitPrice: t("business.packingSlips.unitPrice"),
        lineTotal: t("business.packingSlips.lineTotal"),
        foil: t("cards.foil"),
        items: t("business.packingSlips.items"),
        subtotal: t("business.packingSlips.subtotal"),
        unavailableTitle: t("business.packingSlips.unavailableTitle"),
        unavailableLine: (name, count) => t("business.packingSlips.unavailableLine", { name, count }),
        thanks: t("business.packingSlips.thanks"),
      },
    }),
    pageWidthMm: PACKING_SLIP_PAGE.pageWidth,
    pageHeightMm: PACKING_SLIP_PAGE.pageHeight,
    pageMarginMm: PACKING_SLIP_PAGE_MARGIN_MM,
    fileName: `${PACKING_SLIP_FILE_NAME_PREFIX}-${orderQueries.length === 1 ? guid : `${orderQueries.length}-picks`}.pdf`,
  });

  const run = async (action: "print" | "share") => {
    setRunningAction(action);
    try {
      const document = printableDocument();
      await (action === "print" ? printDocument(document) : shareDocumentAsPdf(document));
    } catch {
      showToast({
        message: t(action === "print" ? "business.packingSlips.printFailed" : "business.packingSlips.shareFailed"),
        tone: "destructive",
      });
    } finally {
      setRunningAction(null);
    }
  };

  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader title={t("business.packingSlips.title")} subtitle={ordersLabel} />
      <PinnedActionsLayout
        actionsDirection="row"
        actions={
          <>
            <Button
              size="lg"
              variant="secondary"
              icon="share"
              label={t("business.packingSlips.sharePdf")}
              loading={runningAction === "share"}
              disabled={!canPrint}
              style={{ flex: 1 }}
              onPress={() => void run("share")}
            />
            <Button
              size="lg"
              icon="printer"
              label={t("business.packingSlips.printButton")}
              loading={runningAction === "print"}
              disabled={!canPrint}
              style={{ flex: 1 }}
              onPress={() => void run("print")}
            />
          </>
        }
      >
        {isLoadingOrders ? (
          <Skeleton width="60%" height={FONT_SIZE.sm} />
        ) : failedOrder ? (
          <QueryErrorState
            error={failedOrder.error}
            onRetry={() => orderQueries.forEach((query) => query.isError && void query.refetch())}
            isRetrying={failedOrder.isFetching}
          />
        ) : slips.length === 0 ? (
          <EmptyState
            icon="printer"
            title={t("business.packingSlips.emptyTitle")}
            description={t("business.packingSlips.emptyDescription")}
          />
        ) : (
          <AppText size="sm" tone="secondary" accessibilityLiveRegion="polite">
            {t("business.packingSlips.count", { count: slips.length })}
          </AppText>
        )}
        <View style={{ gap: SPACING.md }}>
          <SwitchRow
            title={t("business.packingSlips.showImages")}
            value={options.showsImages}
            onValueChange={(value) => changeOption("showsImages", value)}
          />
          <SwitchRow
            title={t("business.packingSlips.showPrices")}
            value={options.showsPrices}
            onValueChange={(value) => changeOption("showsPrices", value)}
          />
        </View>
      </PinnedActionsLayout>
    </View>
  );
}
