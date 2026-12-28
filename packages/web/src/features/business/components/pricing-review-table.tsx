import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PriceChangeAmount, PriceChangePrice } from "@/features/business/components/price-change-cells";
import { PricingReviewMobileList } from "@/features/business/components/pricing-review-mobile-list";
import { FoilFinishBadge } from "@/features/cards/components/foil-finish-badge";
import { CollectionCardDetailDrawer } from "@/features/cards/components/collection-card-detail-drawer";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { PricingReviewTableProps } from "@/lib/interfaces/business";
import type { CollectionCardReference } from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function PricingReviewTable({
  rows,
  previousLabel,
  nextLabel,
  detailLabel,
  alignsDetailRight,
  actionLabel,
  changeLabel,
  hidesPrices,
}: PricingReviewTableProps) {
  const { t } = useTranslation("business");
  const [openCard, setOpenCard] = useState<CollectionCardReference | null>(null);
  const isMobile = useIsMobile();
  const cardDrawer = (
    <CollectionCardDetailDrawer
      card={openCard}
      missingCardMessage={t("reports.pricing.cardMissing")}
      onClose={() => setOpenCard(null)}
    />
  );
  if (isMobile) {
    return (
      <>
        <PricingReviewMobileList
          rows={rows}
          hidesPrices={hidesPrices}
          previousLabel={previousLabel}
          nextLabel={nextLabel}
          onOpenCard={setOpenCard}
        />
        {cardDrawer}
      </>
    );
  }
  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("table.card")}</TableHead>
            {!hidesPrices && (
              <>
                <TableHead className="text-right">{previousLabel}</TableHead>
                <TableHead className="text-right">{nextLabel}</TableHead>
                <TableHead className={cn("text-right", actionLabel && "max-xl:hidden")}>
                  {changeLabel ?? t("reports.pricing.columns.change")}
                </TableHead>
              </>
            )}
            <TableHead className={cn(alignsDetailRight && "text-right")}>{detailLabel}</TableHead>
            {actionLabel && (
              <TableHead>
                <span className="sr-only">{actionLabel}</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => {
            const { card } = row;
            return (
              <TableRow
                key={row.key}
                className={cn(
                  card &&
                    "group relative cursor-pointer hover:bg-foreground/6 focus-within:bg-foreground/6",
                )}
              >
                <TableCell className="max-w-72">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    {card ? (
                      <button
                        type="button"
                        onClick={() => setOpenCard(card)}
                        className="truncate rounded-sm text-left font-medium text-foreground after:absolute after:inset-0 after:content-[''] group-hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        {row.cardName}
                      </button>
                    ) : (
                      <span className="truncate font-medium">{row.cardName}</span>
                    )}
                    <span className="flex flex-wrap items-center gap-1 text-xs text-foreground/70">
                      {[row.setName ?? row.setCode?.toUpperCase(), row.collectorNumber && `#${row.collectorNumber}`]
                        .filter(Boolean)
                        .join(" ")}
                      {row.isFoil && <FoilFinishBadge />}
                      {row.condition && (
                        <Badge variant="outline">
                          {t(`pricingRules.conditions.${row.condition}`, {
                            defaultValue: row.condition,
                          })}
                        </Badge>
                      )}
                      {!!row.copyCount && row.copyCount > 1 && (
                        <span>{t("priceUpdates.copies", { count: row.copyCount })}</span>
                      )}
                    </span>
                  </div>
                </TableCell>
                {!hidesPrices && (
                  <>
                    <TableCell className="text-right tabular-nums">
                      <PriceChangePrice price={row.previousPrice} currency={row.currency} />
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      <PriceChangePrice price={row.nextPrice} currency={row.currency} />
                    </TableCell>
                    <TableCell className={cn("text-right tabular-nums", actionLabel && "max-xl:hidden")}>
                      {row.previousPrice === row.nextPrice ? (
                        t("priceWarnings.noChange")
                      ) : (
                        <PriceChangeAmount change={row} />
                      )}
                    </TableCell>
                  </>
                )}
                <TableCell className={cn("max-w-56 min-w-32 whitespace-normal tabular-nums", alignsDetailRight && "text-right")}>
                  {row.detail}
                </TableCell>
                {actionLabel && (
                  <TableCell className="text-right">
                    <div className="relative z-10 flex justify-end gap-1.5 max-xl:flex-col max-xl:items-end">{row.action}</div>
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {cardDrawer}
    </>
  );
}
