import { LoadErrorCallout } from "@/components/load-error-callout";
import { MissingPrice } from "@/components/missing-price";
import { SkeletonStatus } from "@/components/skeleton-status";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  applyReprice,
  repricePreviewQueryOptions,
} from "@/features/business/api/business";
import { Checkbox } from "@/components/ui/checkbox";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useUndoReprice } from "@/features/bulk-jobs/api/use-undo-reprice";
import { useBusinessAccess, useBusinessAction } from "@/features/business/api/use-business";
import { usePriceSource } from "@/hooks/use-price-source";
import type { RepricePreviewProps } from "@/lib/interfaces/business";
import { toast } from "@/lib/toast";
import {
  FALLBACK_PRICING_RULE_ID,
  REPRICE_PREVIEW_MAX_ROWS,
  type RepriceChange,
} from "@magic-vault/shared";
import { IconArrowRight, IconLoader2 } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  PRICING_CHANGES_PATH,
  REPRICE_UNDO_TOAST_DURATION_MS,
} from "@/lib/constants/business";
import { useTranslation } from "react-i18next";

function RepricePreviewSkeleton() {
  return (
    <SkeletonStatus className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-14 rounded-lg" />
        ))}
      </div>
      {Array.from({ length: 5 }, (_, index) => (
        <Skeleton key={index} className="h-9 rounded-md" />
      ))}
    </SkeletonStatus>
  );
}

export function RepricePreview({ scope, onDone }: RepricePreviewProps) {
  const { t } = useTranslation("business");
  const { orgId, settings } = useBusinessAccess();
  const { format } = usePriceSource();
  const query = useQuery(repricePreviewQueryOptions(orgId, scope));
  const summary = query.data;
  const run = useBusinessAction();
  const { mutate: undoReprice } = useUndoReprice();
  const [isApplying, setIsApplying] = useState(false);
  const isReviewEnabled = useFeatureFlag("repriceReview");
  const [keptScanIds, setKeptScanIds] = useState<ReadonlySet<string>>(new Set());
  const toggleKept = (scanId: string, applies: boolean) =>
    setKeptScanIds((current) => {
      const next = new Set(current);
      if (applies) next.delete(scanId);
      else next.add(scanId);
      return next;
    });
  const applyCount = Math.max((summary?.changedCount ?? 0) - keptScanIds.size, 0);
  const rules = settings?.sell.rules ?? [];

  const ruleName = (ruleId: string | null) =>
    ruleId == null
      ? t("reprice.noRule")
      : ruleId === FALLBACK_PRICING_RULE_ID
        ? t("pricingRules.everythingElse")
        : (rules.find((rule) => rule.id === ruleId)?.name ?? t("reprice.deletedRule"));
  const priceText = (price: number | null) => (price == null ? <MissingPrice /> : format(price));
  const changeDetails = (change: RepriceChange) =>
    [
      change.setCode?.toUpperCase(),
      change.collectorNumber,
      change.condition,
      change.isFoil ? t("reprice.foil") : null,
    ]
      .filter(Boolean)
      .join(" · ");

  const navigate = useNavigate();

  const apply = async () => {
    setIsApplying(true);
    const result = await run(
      () =>
        applyReprice(
          isReviewEnabled && keptScanIds.size > 0
            ? { ...scope, keepScanIds: [...keptScanIds] }
            : scope,
        ),
      undefined,
      { refreshes: ["pricing", "cards"] },
    );
    setIsApplying(false);
    if (!result?.data) return;
    if (result.data.queuedJob) {
      onDone();
      return;
    }
    const { changedCount, runId } = result.data;
    const seeChanges = {
      label: t("reprice.seeChanges"),
      onClick: () => navigate(PRICING_CHANGES_PATH),
    };
    toast.success(t("reprice.applied", { count: changedCount }), {
      ...(runId
        ? {
            duration: REPRICE_UNDO_TOAST_DURATION_MS,
            action: {
              label: t("reprice.undo"),
              onClick: () => undoReprice({ runId, changedCount }),
            },
            cancel: seeChanges,
          }
        : { action: changedCount > 0 ? seeChanges : undefined }),
    });
    onDone();
  };

  return (
    <>
      {query.isLoading ? (
        <RepricePreviewSkeleton />
      ) : !summary ? (
        <LoadErrorCallout message={t("reprice.loadFailed")} onRetry={() => void query.refetch()} />
      ) : (
        <div className="flex flex-col gap-4 md:gap-3">
          <dl className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <div className="rounded-lg bg-foreground/6 px-3 py-2">
              <dt className="text-xs text-foreground/70">{t("reprice.cardCount")}</dt>
              <dd className="text-sm font-semibold tabular-nums">{summary.cardCount}</dd>
            </div>
            <div className="rounded-lg bg-foreground/6 px-3 py-2">
              <dt className="text-xs text-foreground/70">{t("reprice.changedCount")}</dt>
              <dd className="text-sm font-semibold tabular-nums">{summary.changedCount}</dd>
            </div>
            <div className="rounded-lg bg-foreground/6 px-3 py-2">
              <dt className="text-xs text-foreground/70">{t("reprice.unmatchedCount")}</dt>
              <dd className="text-sm font-semibold tabular-nums">{summary.unmatchedCount}</dd>
            </div>
            <div className="rounded-lg bg-foreground/6 px-3 py-2">
              <dt className="text-xs text-foreground/70">{t("reprice.listedValue")}</dt>
              <dd className="flex flex-wrap items-center gap-x-1 text-sm font-semibold tabular-nums">
                <span className="whitespace-nowrap">{format(summary.totalBefore)}</span>
                <IconArrowRight aria-label={t("reprice.becomes")} className="size-3.5 shrink-0" />
                <span className="whitespace-nowrap">{format(summary.totalAfter)}</span>
              </dd>
            </div>
          </dl>
          {summary.ruleCounts.length > 0 && (
            <div className="flex flex-col gap-1">
              <h3 className="text-sm font-semibold">{t("reprice.byRule")}</h3>
              <ul className="flex flex-col gap-0.5 text-sm">
                {summary.ruleCounts.map((entry) => (
                  <li key={entry.ruleId} className="flex justify-between gap-3">
                    <span className="truncate">{ruleName(entry.ruleId)}</span>
                    <span className="tabular-nums text-foreground/70">
                      {t("reprice.cards", { count: entry.count })}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {summary.changes.length === 0 ? (
            <p role="status" className="text-sm text-foreground/70">
              {t("reprice.noChanges")}
            </p>
          ) : (
            <div className="flex flex-col gap-1">
              <h3 className="text-sm font-semibold">
                {t("reprice.changesHeading", { count: REPRICE_PREVIEW_MAX_ROWS })}
              </h3>
              <ul className="flex max-h-72 flex-col divide-y overflow-y-auto rounded-lg bg-foreground/6">
                {summary.changes.map((change) => (
                  <li key={change.scanId} className="flex items-center justify-between gap-3 px-3 py-2">
                    {isReviewEnabled && (
                      <Checkbox
                        checked={!keptScanIds.has(change.scanId)}
                        onCheckedChange={(checked) => toggleKept(change.scanId, checked === true)}
                        aria-label={t("reprice.applyTo", { name: change.name })}
                      />
                    )}
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-medium">{change.name}</span>
                      <span className="truncate text-xs text-foreground/70">
                        {changeDetails(change)} · {ruleName(change.ruleId)}
                      </span>
                    </div>
                    <span className="flex shrink-0 items-center gap-1 text-sm tabular-nums">
                      <span className="text-foreground/70">{priceText(change.previousPrice)}</span>
                      <IconArrowRight aria-label={t("reprice.becomes")} className="size-3.5" />
                      <span className="font-semibold">{priceText(change.nextPrice)}</span>
                    </span>
                  </li>
                ))}
              </ul>
              {isReviewEnabled && (
                <p className="text-xs text-foreground/70">
                  {keptScanIds.size > 0
                    ? t("reprice.keptHint", { count: keptScanIds.size })
                    : t("reprice.untickHint")}
                </p>
              )}
            </div>
          )}
        </div>
      )}
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          {t("actions.cancel")}
        </Button>
        <Button
          disabled={!summary || summary.changedCount === 0 || isApplying}
          onClick={() => void apply()}
        >
          {isApplying && <IconLoader2 className="animate-spin motion-reduce:animate-none" />}
          {t("reprice.apply", { count: applyCount })}
        </Button>
      </DialogFooter>
    </>
  );
}
