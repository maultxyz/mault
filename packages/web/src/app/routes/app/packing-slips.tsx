import { BaseProviders } from "@/app/providers";
import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { PageHeader } from "@/components/page-header";
import { SkeletonStatus } from "@/components/skeleton-status";
import { TableSkeleton } from "@/components/table-skeleton";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { orderQueryOptions } from "@/features/business/api/business";
import {
  shopPhotoQueryOptions,
} from "@/features/business/api/shop-catalogs";
import { PackingSlip } from "@/features/business/components/packing-slip";
import {
  readPackingSlipPrintOptions,
  writePackingSlipPrintOptions,
} from "@/features/business/lib/packing-slips";
import { buildPackingSlips, type PackingSlipPrintOptions } from "@magic-vault/shared";
import { useOrg } from "@/features/companies/api/use-organization";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { MAIN_CONTENT_ID } from "@/lib/constants/a11y";
import { ORDER_PARAM, PICKS_PATH, picksPath } from "@/lib/constants/business";
import {
  PACKING_SLIP_SKELETON_COLUMNS,
  PACKING_SLIP_SKELETON_ROWS,
  PACKING_SLIPS_SKELETON_COUNT,
} from "@/lib/constants/skeletons";
import { IconPackage, IconPrinter } from "@tabler/icons-react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";

function PackingSlips() {
  const { t } = useTranslation("business");
  const { activeOrg } = useOrg();
  const [searchParams] = useSearchParams();
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const location = useLocation();
  const [options, setOptions] = useState<PackingSlipPrintOptions>(
    () => readPackingSlipPrintOptions(),
  );
  const shopPhoto = useQuery({
    ...shopPhotoQueryOptions(activeOrg?.id),
    staleTime: Infinity,
  });
  const logoUrl = shopPhoto.data?.url ?? null;
  const orderGuids = searchParams.getAll(ORDER_PARAM);
  const orderQueries = useQueries({
    queries: orderGuids.map((orderGuid) => orderQueryOptions(orderGuid)),
  });
  const isPending = orderQueries.some((query) => query.isPending);
  const failedQuery = orderQueries.find((query) => query.isError);
  const slips = orderQueries.flatMap((query) => (query.data ? buildPackingSlips(query.data) : []));
  const shopName = activeOrg?.name ?? t("orders.packingSlips.title");

  useEffect(() => {
    const pageStyle = document.createElement("style");
    pageStyle.textContent = "@media print { @page { margin: 0; } }";
    document.head.appendChild(pageStyle);
    return () => {
      pageStyle.remove();
    };
  }, []);

  const printTitle = slips.length > 0
    ? `${t("orders.packingSlips.pageTitle")} ${[...new Set(slips.map((slip) => slip.pickName))].join(", ")}`
    : t("orders.packingSlips.pageTitle");
  useEffect(() => {
    const previousTitle = document.title;
    document.title = printTitle;
    return () => {
      document.title = previousTitle;
    };
  }, [printTitle]);

  const changeOption = (key: keyof PackingSlipPrintOptions, value: boolean) => {
    setOptions((current) => {
      const next = { ...current, [key]: value };
      writePackingSlipPrintOptions(next);
      return next;
    });
  };

  const goBack = () => {
    if (location.key !== "default") navigate(-1);
    else navigate(PICKS_PATH);
  };

  const printOptions = (
    <>
      <Label className="flex items-center gap-2 text-control font-normal">
        <Switch
          checked={options.showsImages}
          onCheckedChange={(checked) => changeOption("showsImages", checked)}
        />
        {t("orders.packingSlips.showImages")}
      </Label>
      <Label className="flex items-center gap-2 text-control font-normal">
        <Switch
          checked={options.showsPrices}
          onCheckedChange={(checked) => changeOption("showsPrices", checked)}
        />
        {t("orders.packingSlips.showPrices")}
      </Label>
    </>
  );
  const printButton = (
    <Button disabled={slips.length === 0} onClick={() => window.print()}>
      <IconPrinter />
      {t("orders.packingSlips.printButton")}
    </Button>
  );

  return (
    <main
      id={MAIN_CONTENT_ID}
      tabIndex={-1}
      className="min-h-dvh bg-background text-foreground outline-none print:bg-white"
    >
      {isMobile && (
        <div className="print:hidden">
          <MobilePageHeader
            title={t("orders.packingSlips.pageTitle")}
            subtitle={t("orders.packingSlips.count", { count: slips.length })}
            onBack={goBack}
          >
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">{printOptions}</div>
              {printButton}
            </div>
          </MobilePageHeader>
        </div>
      )}
      {!isMobile && (
        <div className="contents print:hidden">
          <PageHeader
            title={t("orders.packingSlips.pageTitle")}
            description={t("orders.packingSlips.count", { count: slips.length })}
            backTo={orderGuids.length === 1 ? picksPath(orderGuids[0]) : PICKS_PATH}
            backLabel={t("orders.batch.back")}
            maxWidthClassName="max-w-4xl"
            actions={
              <>
                <div className="mr-2 flex items-center gap-4">{printOptions}</div>
                {printButton}
              </>
            }
          />
        </div>
      )}
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 p-4 md:gap-3 md:px-3 md:py-3 print:max-w-none print:gap-0 print:p-0">
        {isPending ? (
          <SkeletonStatus className="flex flex-col gap-4 md:gap-3">
            {Array.from({
              length: Math.min(orderQueries.length, PACKING_SLIPS_SKELETON_COUNT),
            }).map((_, index) => (
              <div key={index} className="flex flex-col gap-4 rounded-card border bg-card p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <Skeleton className="size-8 shrink-0 rounded-md" />
                    <div className="flex flex-col">
                      <div className="flex h-7 items-center">
                        <Skeleton className="h-4 w-36" />
                      </div>
                      <div className="flex h-5 items-center">
                        <Skeleton className="h-3.5 w-24" />
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton className="h-3.5 w-32" />
                  </div>
                </div>
                <TableSkeleton
                  columns={PACKING_SLIP_SKELETON_COLUMNS}
                  rows={PACKING_SLIP_SKELETON_ROWS}
                />
                <div className="ml-auto flex w-full max-w-xs justify-between">
                  <Skeleton className="h-3.5 w-12" />
                  <Skeleton className="h-3.5 w-8" />
                </div>
              </div>
            ))}
          </SkeletonStatus>
        ) : failedQuery ? (
          <LoadErrorCallout
            message={t("errors.loadFailed")}
            onRetry={() => void failedQuery.refetch()}
          />
        ) : slips.length === 0 ? (
          <EmptyState
            icon={IconPackage}
            title={t("orders.packingSlips.emptyTitle")}
            description={t("orders.packingSlips.emptyDescription")}
          />
        ) : (
          slips.map((slip) => (
            <PackingSlip
              key={slip.key}
              slip={slip}
              shopName={shopName}
              showsPrices={options.showsPrices}
              showsImages={options.showsImages}
              logoUrl={logoUrl}
            />
          ))
        )}
      </div>
    </main>
  );
}

export default function PackingSlipsPage() {
  return (
    <BaseProviders>
      <PackingSlips />
    </BaseProviders>
  );
}
