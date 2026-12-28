import { intakeReference } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { useToast } from "@/components/ui/toast-provider";
import { intakeReceiptQueryOptions } from "@/features/business/api/business";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { buildIntakeReceiptHtml } from "@/features/business/lib/intake-receipt-html";
import { printDocument, shareDocumentAsPdf } from "@/features/business/lib/print-document";
import { useActiveOrg } from "@/hooks/use-org";
import { usePricing } from "@/hooks/use-pricing";
import { useTheme } from "@/hooks/use-theme";
import { INTAKE_RECEIPT_FILE_NAME_PREFIX } from "@/lib/constants/business";
import { PACKING_SLIP_PAGE, PACKING_SLIP_PAGE_MARGIN_MM } from "@/lib/constants/packing-slips";
import { formatDateTime } from "@/lib/dates";
import type { PrintableDocument } from "@/lib/interfaces/printing";

export default function IntakeReceiptScreen() {
  const { guid } = useLocalSearchParams<{ guid: string }>();
  const { t, i18n } = useTranslation();
  const colors = useTheme();
  const { showToast } = useToast();
  const activeOrg = useActiveOrg();
  const { format } = usePricing();
  const access = useQuery(businessAccessQueryOptions(activeOrg?.id ?? null));
  const receiptQuery = useQuery(intakeReceiptQueryOptions(guid));
  const [runningAction, setRunningAction] = useState<"print" | "share" | null>(null);
  const receipt = receiptQuery.data;
  const isAccepted = receipt?.status === "accepted";
  const title = t(isAccepted ? "business.receipt.title" : "business.receipt.quoteTitle");
  const showsMoney = access.data?.canViewCosts === true;
  const paidLabel = t("business.receipt.paid", {
    method: receipt?.payoutMethod ? t(`business.intake.payout.${receipt.payoutMethod}`) : "",
  });
  const total = isAccepted ? receipt.paidTotal : receipt?.cashOffer;

  const run = async (action: "print" | "share") => {
    if (!receipt) return;
    setRunningAction(action);
    try {
      const document: PrintableDocument = {
        html: buildIntakeReceiptHtml({
          receipt,
          shopName: activeOrg?.name ?? title,
          showsMoney,
          formatPrice: format,
          formatDate: (value) => formatDateTime(value, i18n.language),
          language: i18n.language,
          strings: {
            title,
            customer: t("business.receipt.customer"),
            date: t("business.receipt.date"),
            reference: t("business.receipt.reference", { reference: intakeReference(receipt.guid) }),
            card: t("business.packingSlips.card"),
            set: t("business.packingSlips.set"),
            condition: t("business.packingSlips.condition"),
            offer: t("business.receipt.offer"),
            foil: t("cards.foil"),
            cards: t("business.receipt.cards"),
            cardsTotal: t("business.receipt.cardsTotal"),
            creditBonus: t("business.receipt.creditBonus"),
            paid: paidLabel,
            cashOffer: t("business.intake.stats.cash"),
            creditOffer: t("business.intake.stats.credit"),
            customerSignature: t("business.receipt.customerSignature"),
            staffSignature: t("business.receipt.staffSignature"),
          },
        }),
        pageWidthMm: PACKING_SLIP_PAGE.pageWidth,
        pageHeightMm: PACKING_SLIP_PAGE.pageHeight,
        pageMarginMm: PACKING_SLIP_PAGE_MARGIN_MM,
        fileName: `${INTAKE_RECEIPT_FILE_NAME_PREFIX}-${intakeReference(receipt.guid)}.pdf`,
      };
      await (action === "print" ? printDocument(document) : shareDocumentAsPdf(document));
    } catch {
      showToast({
        message: t(action === "print" ? "business.receipt.printFailed" : "business.receipt.shareFailed"),
        tone: "destructive",
      });
    } finally {
      setRunningAction(null);
    }
  };
  const isUnavailable = !receipt || !access.data || runningAction !== null;

  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader title={receipt ? title : t("business.receipt.title")} subtitle={receipt?.customerName ?? null} />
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
              disabled={isUnavailable}
              style={{ flex: 1 }}
              onPress={() => void run("share")}
            />
            <Button
              size="lg"
              icon="printer"
              label={t("business.receipt.print")}
              loading={runningAction === "print"}
              disabled={isUnavailable}
              style={{ flex: 1 }}
              onPress={() => void run("print")}
            />
          </>
        }
      >
        {receiptQuery.isPending ? (
          <ListSkeleton rows={4} />
        ) : !receipt ? (
          <QueryErrorState
            error={receiptQuery.error}
            onRetry={() => void receiptQuery.refetch()}
            isRetrying={receiptQuery.isFetching}
          />
        ) : (
          <ListGroup>
            <ListRow title={t("business.receipt.customer")} value={receipt.customerName} />
            <ListRow
              title={t("business.receipt.date")}
              value={formatDateTime(receipt.acceptedAt ?? receipt.createdAt, i18n.language)}
            />
            <ListRow title={t("business.intake.reference")} value={intakeReference(receipt.guid)} />
            <ListRow title={t("business.receipt.cards")} value={String(receipt.cardCount + (receipt.goneCards?.length ?? 0))} />
            {showsMoney && total != null ? (
              <ListRow title={isAccepted ? paidLabel : t("business.intake.stats.cash")} value={format(total)} />
            ) : null}
          </ListGroup>
        )}
      </PinnedActionsLayout>
    </View>
  );
}
