import { LoadErrorCallout } from "@/components/load-error-callout";
import { MissingPrice } from "@/components/missing-price";
import { SkeletonStatus } from "@/components/skeleton-status";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { applyReprice, repricePreviewQueryOptions } from "@/features/business/api/business";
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
  const run = useBusinessAction();
  const [isApplying, setIsApplying] = useState(false);
  const query = useQuery(repricePreviewQueryOptions(orgId, scope));
  const summary = query.data;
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

  const apply = async () => {
    setIsApplying(true);
    const result = await run(() => applyReprice(scope));
    setIsApplying(false);
    if (!result?.data) return;
    toast.success(t("reprice.applied", { count: result.data.changedCount }));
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
              <dd className="flex items-center gap-1 text-sm font-semibold tabular-nums">
                {format(summary.totalBefore)}
                <IconArrowRight aria-label={t("reprice.becomes")} className="size-3.5" />
                {format(summary.totalAfter)}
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
                    <div className="flex min-w-0 flex-col">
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
          {t("reprice.apply", { count: summary?.changedCount ?? 0 })}
        </Button>
      </DialogFooter>
    </>
  );
}
