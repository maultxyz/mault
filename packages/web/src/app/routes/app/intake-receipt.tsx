import { PAGE_TITLE_CLASS } from "@/lib/constants/nav";
import { useDocumentTitle } from "@/hooks/use-document-title";
import { MAIN_CONTENT_ID } from "@/lib/constants/a11y";
import { BaseProviders } from "@/app/providers";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { SkeletonStatus } from "@/components/skeleton-status";
import { TableSkeleton } from "@/components/table-skeleton";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { intakeLotReceiptQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { formatDateTime } from "@/features/business/lib/format";
import { useOrg } from "@/features/companies/api/use-organization";
import { usePriceSource } from "@/hooks/use-price-source";
import { intakeReceiptLines, intakeReference } from "@magic-vault/shared";
import { IconArrowLeft, IconPrinter } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useEffect, useRef } from "react";
import { intakeLotPath, RECEIPT_PRINT_PARAM } from "@/lib/constants/business";
import { RECEIPT_SKELETON_COLUMNS, RECEIPT_SKELETON_ROWS } from "@/lib/constants/skeletons";

function IntakeReceipt() {
  const { t } = useTranslation("business");
  const { guid } = useParams();
  const { activeOrg } = useOrg();
  const { access } = useBusinessAccess();
  const { format } = usePriceSource();
  const {
    data: lot,
    isLoading,
    isError,
    refetch,
  } = useQuery(intakeLotReceiptQueryOptions(guid));
  const [searchParams] = useSearchParams();
  const autoPrint = searchParams.get(RECEIPT_PRINT_PARAM) === "1";
  const printedRef = useRef(false);
  useDocumentTitle(t("receipt.title"));

  useEffect(() => {
    if (!autoPrint || !lot || printedRef.current) return;
    printedRef.current = true;
    window.print();
  }, [autoPrint, lot]);

  if (isLoading || !lot) {
    return (
      <main
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        className="mx-auto w-full max-w-3xl p-4 outline-none md:px-3 md:py-2"
      >
        <h1 className="sr-only">{t("receipt.title")}</h1>
        {isError ? (
          <LoadErrorCallout
            message={t("errors.loadFailed")}
            onRetry={() => void refetch()}
          />
        ) : (
          <SkeletonStatus className="flex flex-col gap-6 md:gap-4">
            <div className="flex items-center justify-between gap-2 border-b pb-3 md:pb-2">
              <Skeleton className="h-10 w-36 rounded-lg md:h-7" />
              <Skeleton className="h-10 w-20 rounded-lg md:h-7" />
            </div>
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1.5">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-3.5 w-28" />
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <Skeleton className="h-3.5 w-36" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-3.5 w-32" />
            </div>
            <TableSkeleton columns={RECEIPT_SKELETON_COLUMNS} rows={RECEIPT_SKELETON_ROWS} />
            <div className="ml-auto flex w-full max-w-xs flex-col gap-2">
              <div className="flex justify-between">
                <Skeleton className="h-3.5 w-12" />
                <Skeleton className="h-3.5 w-8" />
              </div>
              <div className="flex justify-between">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-3.5 w-14" />
              </div>
            </div>
          </SkeletonStatus>
        )}
      </main>
    );
  }

  const showMoney = access?.canViewCosts ?? false;
  const lines = intakeReceiptLines(lot);
  const isAccepted = lot.status === "accepted";
  const money = (value: number | null) => (value == null ? "-" : format(value));
  const creditBonus =
    lot.payoutMethod === "credit" && lot.cashOffer != null && lot.paidTotal != null
      ? Math.round((lot.paidTotal - lot.cashOffer) * 100) / 100
      : null;

  return (
    <main
      id={MAIN_CONTENT_ID}
      tabIndex={-1}
      className="min-h-dvh bg-card text-foreground outline-none"
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 md:gap-4 md:px-3 md:py-2 print:p-0">
        <div className="flex flex-wrap items-center justify-between gap-1.5 border-b pb-3 md:pb-2 print:hidden">
          <Button
            variant="outline"
            nativeButton={false}
            role="link"
            render={<Link to={intakeLotPath(lot.guid)} />}
          >
            <IconArrowLeft />
            {t("receipt.backToIntake")}
          </Button>
          <Button onClick={() => window.print()}>
            <IconPrinter />
            {t("receipt.print")}
          </Button>
        </div>

        <div className="flex items-start justify-between gap-4 text-sm">
          <div className="min-w-0">
            <h1 className={PAGE_TITLE_CLASS}>{activeOrg?.name ?? t("receipt.title")}</h1>
            {activeOrg?.name && (
              <p className="text-foreground/70">
                {t(isAccepted ? "receipt.title" : "receipt.quoteTitle")}
              </p>
            )}
          </div>
          <div className="shrink-0 text-right">
            <p className="font-medium">
              <span className="sr-only">{t("receipt.date")}: </span>
              {formatDateTime(lot.acceptedAt ?? lot.createdAt)}
            </p>
            <p className="text-xs text-foreground/70">
              {t("receipt.reference", { reference: intakeReference(lot.guid) })}
            </p>
          </div>
        </div>

        <div className="text-sm">
          <p className="text-xs text-foreground/70">
            {t(`intake.sourceTypes.${lot.sourceType}`)}
          </p>
          <p className="font-medium wrap-anywhere">{lot.customerName}</p>
          {lot.customerContact && <p className="wrap-anywhere">{lot.customerContact}</p>}
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("table.card")}</TableHead>
              <TableHead>{t("table.set")}</TableHead>
              <TableHead>{t("table.condition")}</TableHead>
              {showMoney && (
                <TableHead className="text-right">{t("table.offer")}</TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {lines.map((entry) => (
              <TableRow key={entry.key}>
                <TableCell className="whitespace-normal">
                  {entry.name}
                  {entry.isFoil ? ` (${t("table.foil")})` : ""}
                </TableCell>
                <TableCell className="max-md:whitespace-normal">
                  {entry.setCode?.toUpperCase()} {entry.collectorNumber}
                </TableCell>
                <TableCell>{entry.condition}</TableCell>
                {showMoney && (
                  <TableCell className="text-right tabular-nums">
                    {money(isAccepted ? entry.acquisitionCost : entry.offer)}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>

        <div className="ml-auto flex w-full max-w-xs flex-col gap-1 text-sm">
          <div className="flex justify-between">
            <span>{t("receipt.cards")}</span>
            <span className="tabular-nums">{lot.cardCount + (lot.goneCards?.length ?? 0)}</span>
          </div>
          {showMoney && isAccepted && creditBonus != null && (
            <>
              <div className="flex justify-between border-t pt-1">
                <span>{t("receipt.cardsTotal")}</span>
                <span className="tabular-nums">{money(lot.cashOffer)}</span>
              </div>
              <div className="flex justify-between">
                <span>{t("receipt.creditBonus")}</span>
                <span className="tabular-nums">{money(creditBonus)}</span>
              </div>
            </>
          )}
          {showMoney && isAccepted && (
            <div className="flex justify-between border-t pt-1 font-semibold">
              <span>
                {t("receipt.paid", {
                  method: lot.payoutMethod
                    ? t(`intake.payout.${lot.payoutMethod}`)
                    : "",
                })}
              </span>
              <span className="tabular-nums">{money(lot.paidTotal)}</span>
            </div>
          )}
          {showMoney && !isAccepted && (
            <>
              <div className="flex justify-between border-t pt-1 font-semibold">
                <span>{t("intake.stats.cash")}</span>
                <span className="tabular-nums">{money(lot.cashOffer)}</span>
              </div>
              <div className="flex justify-between">
                <span>{t("intake.stats.credit")}</span>
                <span className="tabular-nums">{money(lot.creditOffer)}</span>
              </div>
            </>
          )}
        </div>

        <div className="mt-8 grid grid-cols-2 gap-8 text-xs text-foreground/70">
          <div className="border-t pt-1">{t("receipt.customerSignature")}</div>
          <div className="border-t pt-1">{t("receipt.staffSignature")}</div>
        </div>
      </div>
    </main>
  );
}

export default function IntakeReceiptPage() {
  return (
    <BaseProviders>
      <IntakeReceipt />
    </BaseProviders>
  );
}
