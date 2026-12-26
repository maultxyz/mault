import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { DividedRowsSkeleton } from "@/components/divided-rows-skeleton";
import { Button } from "@/components/ui/button";
import { useOrg } from "@/features/companies/api/use-organization";
import {
  marketplaceKeys,
  marketplaceStockRemovalsQueryOptions,
  markMarketplaceStockRemoved,
  sendMarketplaceStockChanges,
} from "@/features/marketplaces/api/marketplaces";
import type { MarketplaceStockChangesProps } from "@/lib/interfaces/marketplaces";
import { toast } from "@/lib/toast";
import {
  marketplaceByKey,
  type MarketplaceStockRemoval,
  type MarketplaceStockRemovalList,
  type Result,
} from "@magic-vault/shared";
import { IconChecks, IconExternalLink, IconLoader2, IconSend } from "@tabler/icons-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function MarketplaceStockChanges({ status, canManage }: MarketplaceStockChangesProps) {
  const { t } = useTranslation("settings");
  const queryClient = useQueryClient();
  const { activeOrg } = useOrg();
  const orgId = activeOrg?.id;
  const marketplace = marketplaceByKey(status.marketplace);
  const isChecklist = marketplace?.integration.stockSync !== "automatic";
  const removalsQuery = useQuery({
    ...marketplaceStockRemovalsQueryOptions(orgId, status.marketplace),
    enabled: !!orgId && isChecklist,
  });
  const [isSending, setIsSending] = useState(false);
  const [busyRemovalIds, setBusyRemovalIds] = useState<string[]>([]);
  if (!marketplace) return null;
  const name = marketplace.name;

  const refresh = () => void queryClient.invalidateQueries({ queryKey: marketplaceKeys.root(orgId) });

  const sendNow = async () => {
    setIsSending(true);
    try {
      const result = await sendMarketplaceStockChanges(status.marketplace);
      if (!result.success || !result.data || result.data.errorCode) {
        toast.error(t("marketplaces.sendFailed", { marketplace: name }));
        return;
      }
      toast.success(t("marketplaces.sent", { count: result.data.removedCount, marketplace: name }));
    } catch {
      toast.error(t("marketplaces.sendFailed", { marketplace: name }));
    } finally {
      setIsSending(false);
      refresh();
    }
  };

  const markRemoved = async (removals: MarketplaceStockRemoval[]) => {
    const removalIds = removals.flatMap((removal) => removal.removalIds);
    const queryKey = marketplaceKeys.stockRemovals(orgId, status.marketplace);
    const previous = queryClient.getQueryData<Result<MarketplaceStockRemovalList>>(queryKey);
    queryClient.setQueryData<Result<MarketplaceStockRemovalList>>(queryKey, (current) =>
      current?.data
        ? {
            ...current,
            data: {
              removals: current.data.removals.filter((removal) => !removals.includes(removal)),
              totalCount: Math.max(0, current.data.totalCount - removalIds.length),
            },
          }
        : current,
    );
    setBusyRemovalIds((current) => [...current, ...removalIds]);
    try {
      const result = await markMarketplaceStockRemoved(status.marketplace, removalIds);
      if (!result.success || !result.data) throw new Error(result.message);
      toast.success(t("marketplaces.removals.markedRemoved", { count: removals.reduce((sum, removal) => sum + removal.quantity, 0) }));
    } catch {
      queryClient.setQueryData(queryKey, previous);
      toast.error(t("marketplaces.removals.markFailed"));
    } finally {
      setBusyRemovalIds((current) => current.filter((id) => !removalIds.includes(id)));
      refresh();
    }
  };

  if (!isChecklist) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-foreground/70" role="status">
          {status.pendingStockRemovalCount > 0
            ? t("marketplaces.pending", { count: status.pendingStockRemovalCount, marketplace: name })
            : t("marketplaces.nothingPending", { marketplace: name })}
        </p>
        {canManage && status.pendingStockRemovalCount > 0 && (
          <Button variant="outline" onClick={() => void sendNow()} disabled={isSending}>
            {isSending ? <IconLoader2 className="animate-spin motion-reduce:animate-none" /> : <IconSend />}
            {t("marketplaces.sendNow")}
          </Button>
        )}
      </div>
    );
  }

  if (removalsQuery.isError) {
    return (
      <LoadErrorCallout message={t("marketplaces.removals.loadFailed")} onRetry={() => void removalsQuery.refetch()} />
    );
  }
  if (removalsQuery.isPending) return <DividedRowsSkeleton rows={2} />;
  const list = removalsQuery.data?.data;
  if (!list || list.removals.length === 0) {
    return (
      <EmptyState
        size="compact"
        title={t("marketplaces.removals.emptyTitle", { marketplace: name })}
        description={t("marketplaces.removals.emptyDescription", { marketplace: name })}
      />
    );
  }
  const shownCount = list.removals.reduce((sum, removal) => sum + removal.removalIds.length, 0);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{t("marketplaces.removals.heading", { marketplace: name })}</h3>
        <Button variant="outline" onClick={() => void markRemoved(list.removals)} disabled={busyRemovalIds.length > 0}>
          <IconChecks />
          {t("marketplaces.removals.markAllRemoved")}
        </Button>
      </div>
      <ul className="flex flex-col divide-y divide-border rounded-lg bg-foreground/6">
        {list.removals.map((removal) => {
          const isBusy = removal.removalIds.some((id) => busyRemovalIds.includes(id));
          const details = [
            removal.setName,
            removal.collectorNumber ? `#${removal.collectorNumber}` : null,
            removal.condition,
            removal.isFoil ? t("marketplaces.removals.foil") : null,
            removal.language?.toUpperCase() ?? null,
            t(`marketplaces.removals.reasons.${removal.reason}`),
          ].filter(Boolean);
          return (
            <li key={removal.removalIds[0]} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{removal.name}</p>
                <p className="truncate text-xs text-foreground/70">{details.join(" · ")}</p>
              </div>
              <span className="text-sm tabular-nums">
                {t("marketplaces.removals.quantity", { count: removal.quantity })}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {removal.sellerListingUrl && (
                  <Button
                    variant="ghost"
                    nativeButton={false}
                    render={<a href={removal.sellerListingUrl} target="_blank" rel="noopener noreferrer" />}
                  >
                    {t("marketplaces.removals.open", { marketplace: name })}
                    <IconExternalLink />
                  </Button>
                )}
                <Button
                  variant="outline"
                  onClick={() => void markRemoved([removal])}
                  disabled={isBusy}
                  aria-label={t("marketplaces.removals.markRemovedLabel", { card: removal.name })}
                >
                  {t("marketplaces.removals.markRemoved")}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      {list.totalCount > shownCount && (
        <p className="text-xs text-foreground/70">
          {t("marketplaces.removals.more", { shown: shownCount, total: list.totalCount })}
        </p>
      )}
    </div>
  );
}
