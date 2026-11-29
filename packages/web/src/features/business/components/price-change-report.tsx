import { Callout } from "@/components/callout";
import { EmptyState } from "@/components/empty-state";
import { ListPagination } from "@/components/list-pagination";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { MissingPrice } from "@/components/missing-price";
import { SkeletonStatus } from "@/components/skeleton-status";
import { TableSkeleton } from "@/components/table-skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { priceChangesQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { formatDateTime, formatPercent } from "@/features/business/lib/format";
import { priceChangeDelta } from "@/features/business/lib/price-changes";
import {
  ACTIVITY_ALL_FILTER,
  BUSINESS_TABLE_SKELETON_ROWS,
  PRICE_CHANGES_SKELETON_COLUMNS,
} from "@/lib/constants/business";
import type {
  PriceChangeAmountCellProps,
  PriceChangePriceCellProps,
} from "@/lib/interfaces/business";
import {
  CARD_PRICE_CHANGE_SOURCES,
  FALLBACK_PRICING_RULE_ID,
  formatPriceInCurrency,
  type CardPriceChange,
  type CardPriceChangeSource,
} from "@magic-vault/shared";
import {
  IconArrowDownRight,
  IconArrowUpRight,
  IconLock,
  IconTag,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { CollectionCardDetailDrawer } from "@/features/cards/components/collection-card-detail-drawer";
import type { CollectionCardReference } from "@/lib/interfaces/cards";

function PriceCell({ price, currency }: PriceChangePriceCellProps) {
  return price == null ? <MissingPrice /> : <>{formatPriceInCurrency(price, currency)}</>;
}

function PriceChangeCell({ change }: PriceChangeAmountCellProps) {
  const { t } = useTranslation("business");
  const delta = priceChangeDelta(change.previousPrice, change.nextPrice);
  if (!delta) return <MissingPrice />;
  const isIncrease = delta.amount >= 0;
  const ArrowIcon = isIncrease ? IconArrowUpRight : IconArrowDownRight;
  const sign = isIncrease ? "+" : "-";
  const amountText = `${sign}${formatPriceInCurrency(Math.abs(delta.amount), change.currency)}`;
  const percentText =
    delta.ratio == null ? null : `${sign}${formatPercent(Math.abs(delta.ratio))}`;
  return (
    <span className="inline-flex items-center justify-end gap-1">
      <ArrowIcon aria-hidden className="size-3.5 shrink-0" />
      <span className="sr-only">
        {isIncrease ? t("reports.pricing.increase") : t("reports.pricing.decrease")}
      </span>
      {percentText ? `${amountText} (${percentText})` : amountText}
    </span>
  );
}

export function PriceChangeReportView() {
  const { t } = useTranslation("business");
  const { orgId, access } = useBusinessAccess();
  const [page, setPage] = useState(1);
  const [source, setSource] = useState<CardPriceChangeSource | null>(null);
  const [openCard, setOpenCard] = useState<CollectionCardReference | null>(null);
  const allowed = access?.canViewActivity ?? false;
  const { data, isError, refetch } = useQuery({
    ...priceChangesQueryOptions(orgId, page, source),
    enabled: !!orgId && allowed,
  });

  if (access && !allowed) {
    return (
      <Callout variant="info" icon={IconLock}>
        {t("reports.staff.noAccess")}
      </Callout>
    );
  }

  const pageCount = data ? Math.max(Math.ceil(data.total / data.pageSize), 1) : 1;
  const pagination = data
    ? {
        page: data.page,
        pageCount,
        from: (data.page - 1) * data.pageSize + 1,
        to: (data.page - 1) * data.pageSize + data.entries.length,
        total: data.total,
        setPage,
      }
    : null;

  const reasonOf = (change: CardPriceChange) => {
    const sourceLabel = t(`reports.pricing.sources.${change.source}`);
    const ruleLabel =
      change.ruleId === FALLBACK_PRICING_RULE_ID
        ? t("pricingRules.everythingElse")
        : change.ruleName;
    return ruleLabel ? `${sourceLabel} · ${ruleLabel}` : sourceLabel;
  };

  return (
    <div className="flex flex-col gap-4 md:gap-2">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-heading text-sm font-semibold">{t("reports.pricing.heading")}</h2>
          <p className="text-xs text-foreground/70">{t("reports.pricing.description")}</p>
        </div>
        <Select
          value={source ?? ACTIVITY_ALL_FILTER}
          onValueChange={(value) => {
            setSource(
              CARD_PRICE_CHANGE_SOURCES.find((option) => option === value) ?? null,
            );
            setPage(1);
          }}
        >
          <SelectTrigger className="w-52" aria-label={t("reports.pricing.filterSource")}>
            <SelectValue>
              {source ? t(`reports.pricing.sources.${source}`) : t("reports.pricing.allSources")}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ACTIVITY_ALL_FILTER}>{t("reports.pricing.allSources")}</SelectItem>
            {CARD_PRICE_CHANGE_SOURCES.map((option) => (
              <SelectItem key={option} value={option}>
                {t(`reports.pricing.sources.${option}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {isError && !data ? (
        <LoadErrorCallout message={t("errors.loadFailed")} onRetry={() => void refetch()} />
      ) : !data ? (
        <SkeletonStatus>
          <TableSkeleton
            columns={PRICE_CHANGES_SKELETON_COLUMNS}
            rows={BUSINESS_TABLE_SKELETON_ROWS}
          />
        </SkeletonStatus>
      ) : data.entries.length === 0 ? (
        <EmptyState
          size="compact"
          icon={IconTag}
          title={t("reports.pricing.empty")}
          description={t("reports.pricing.emptyDescription")}
        />
      ) : (
        <>
          {pagination && <ListPagination alignsEnd pagination={pagination} />}
          <div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("table.date")}</TableHead>
                  <TableHead>{t("table.card")}</TableHead>
                  <TableHead className="text-right">{t("reports.pricing.columns.oldPrice")}</TableHead>
                  <TableHead className="text-right">{t("reports.pricing.columns.newPrice")}</TableHead>
                  <TableHead className="text-right">{t("reports.pricing.columns.change")}</TableHead>
                  <TableHead>{t("reports.pricing.columns.reason")}</TableHead>
                  <TableHead>{t("reports.pricing.columns.changedBy")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.entries.map((change) => (
                  <TableRow
                    key={change.id}
                    className={cn(
                      change.scanId &&
                        change.collectionGuid &&
                        "group relative cursor-pointer hover:bg-foreground/6 focus-within:bg-foreground/6",
                    )}
                  >
                    <TableCell className="text-foreground/70">
                      {formatDateTime(change.changedAt)}
                    </TableCell>
                    <TableCell className="max-w-72">
                      <div className="flex min-w-0 flex-col gap-0.5">
                        {change.scanId && change.collectionGuid ? (
                          <button
                            type="button"
                            onClick={() =>
                              setOpenCard({
                                collectionGuid: change.collectionGuid ?? "",
                                scanId: change.scanId ?? "",
                              })
                            }
                            className="truncate rounded-sm text-left font-medium text-foreground after:absolute after:inset-0 after:content-[''] group-hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                          >
                            {change.cardName}
                          </button>
                        ) : (
                          <span className="truncate font-medium">{change.cardName}</span>
                        )}
                        <span className="flex flex-wrap items-center gap-1 text-xs text-foreground/70">
                          {[change.setCode?.toUpperCase(), change.collectorNumber && `#${change.collectorNumber}`]
                            .filter(Boolean)
                            .join(" ")}
                          {change.isFoil && <Badge variant="outline">{t("table.foil")}</Badge>}
                          {change.condition && (
                            <Badge variant="outline">
                              {t(`pricingRules.conditions.${change.condition}`, {
                                defaultValue: change.condition,
                              })}
                            </Badge>
                          )}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      <PriceCell price={change.previousPrice} currency={change.currency} />
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      <PriceCell price={change.nextPrice} currency={change.currency} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      <PriceChangeCell change={change} />
                    </TableCell>
                    <TableCell className="max-w-56 truncate">{reasonOf(change)}</TableCell>
                    <TableCell className="max-w-40 truncate text-foreground/70">
                      {change.userName ?? t("reports.pricing.automatic")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {pagination && <ListPagination alignsEnd pagination={pagination} />}
        </>
      )}
      <CollectionCardDetailDrawer
        card={openCard}
        missingCardMessage={t("reports.pricing.cardMissing")}
        onClose={() => setOpenCard(null)}
      />
    </div>
  );
}
