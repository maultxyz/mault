import { CompactCount, CompactPrice } from "@/components/compact-value";
import { openIntakeLotsQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { IntakeCancelDialog } from "@/features/business/components/intake-cancel-dialog";
import { useCollections } from "@/features/collections/api/use-collections";
import { INTAKE_LOT_PARAM, INTAKE_PATH } from "@/lib/constants/business";
import { isScannerPagePath } from "@/lib/scanner-pathname";
import { useSecondaryRequestsEnabled } from "@/lib/initial-load-context";
import { bulkJobLabel, bulkJobPercent } from "@magic-vault/shared";
import { IconArrowRight, IconX } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";

export function IntakeBanner() {
  const { t } = useTranslation("business");
  const { pathname } = useLocation();
  const { orgId, access } = useBusinessAccess();
  const { activeCollection } = useCollections();
  const areSecondaryRequestsEnabled = useSecondaryRequestsEnabled();
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const { data: lots = [] } = useQuery({
    ...openIntakeLotsQueryOptions(orgId),
    enabled: !!orgId && areSecondaryRequestsEnabled,
  });
  const lot = lots.find(
    (candidate) =>
      candidate.status === "open" &&
      candidate.collectionGuid === activeCollection?.guid,
  );

  if (!lot || pathname.startsWith(INTAKE_PATH) || isScannerPagePath(pathname)) {
    return null;
  }

  const bulkJob = lot.bulkJob;
  const showMoney = !bulkJob && access?.canViewCosts && lot.cashOffer != null;

  const canCancel = !bulkJob && (access?.canCancelIntakes ?? false);

  return (
    <div className="flex shrink-0 items-stretch border-b border-info-border bg-info-muted text-info-foreground animate-in fade-in-0 motion-reduce:animate-none">
      <div role="status" className="flex min-w-0 flex-1 flex-wrap items-center gap-x-6 gap-y-1 px-4 py-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            {bulkJob?.hasFailed
              ? t("common:bulkJobs.failedTitle", {
                  task: t(`common:bulkJobs.task.${bulkJobLabel(bulkJob)}`, { name: lot.customerName }),
                })
              : bulkJob
                ? t(`common:bulkJobs.running.${bulkJobLabel(bulkJob)}`, {
                    name: lot.customerName,
                    percent: bulkJobPercent(bulkJob),
                  })
                : t("banner.title", { name: lot.customerName })}
          </p>
          <p className="truncate text-xs">
            {bulkJob?.hasFailed
              ? t("common:bulkJobs.stoppedHint")
              : bulkJob
                ? t("common:bulkJobs.counts", {
                    processed: bulkJob.processedCount,
                    total: bulkJob.totalCount,
                  })
                : t("banner.description", { collection: lot.collectionName })}
          </p>
        </div>
        <div className="flex items-center gap-6 tabular-nums">
          <div className="text-right">
            <p className="text-2xs">{t("intake.stats.cards")}</p>
            <p className="text-sm font-semibold">
              <CompactCount value={lot.cardCount} />
            </p>
          </div>
          {showMoney && (
            <div className="text-right">
              <p className="text-2xs">{t("intake.stats.cash")}</p>
              <p className="text-sm font-semibold">
                <CompactPrice value={lot.cashOffer ?? 0} />
              </p>
            </div>
          )}
        </div>
      </div>
      <Link
        to={`${INTAKE_PATH}?${INTAKE_LOT_PARAM}=${lot.guid}`}
        className="flex shrink-0 items-center gap-1.5 border-l border-info-border px-4 text-sm font-medium transition-colors hover:bg-info-border/40 focus-visible:bg-info-border/40 focus-visible:outline-none"
      >
        {t("banner.open")}
        <IconArrowRight className="size-4" />
      </Link>
      {canCancel && (
        <button
          type="button"
          aria-label={t("intake.cancelLot")}
          title={t("intake.cancelLot")}
          onClick={() => setIsCancelOpen(true)}
          className="flex min-w-11 shrink-0 items-center justify-center border-l border-info-border transition-colors hover:bg-info-border/40 focus-visible:bg-info-border/40 focus-visible:outline-none"
        >
          <IconX aria-hidden className="size-4" />
        </button>
      )}
      {canCancel && (
        <IntakeCancelDialog lot={lot} open={isCancelOpen} onOpenChange={setIsCancelOpen} />
      )}
    </div>
  );
}
