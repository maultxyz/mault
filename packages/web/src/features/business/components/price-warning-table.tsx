import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PriceChangeAmount, PriceChangePrice } from "@/features/business/components/price-change-cells";
import { PriceWarningSellPrice } from "@/features/business/components/price-warning-sell-price";
import { FoilFinishBadge } from "@/features/cards/components/foil-finish-badge";
import type { PriceWarningListProps } from "@/lib/interfaces/business";
import { IconCheck } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function PriceWarningTable({
  entries,
  isReviewing,
  onOpenCard,
  onMarkReviewed,
}: PriceWarningListProps) {
  const { t } = useTranslation("business");
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("table.card")}</TableHead>
          <TableHead className="text-right">{t("priceWarnings.columns.marketBefore")}</TableHead>
          <TableHead className="text-right">{t("priceWarnings.columns.marketNow")}</TableHead>
          <TableHead className="text-right">{t("priceWarnings.columns.change")}</TableHead>
          <TableHead className="text-right">{t("priceWarnings.columns.sellPrice")}</TableHead>
          {onMarkReviewed && (
            <TableHead>
              <span className="sr-only">{t("priceWarnings.columns.actions")}</span>
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map((warning) => (
          <TableRow
            key={warning.scanId}
            className="group relative cursor-pointer hover:bg-foreground/6 focus-within:bg-foreground/6"
          >
            <TableCell className="max-w-72">
              <div className="flex min-w-0 flex-col gap-0.5">
                <button
                  type="button"
                  onClick={() =>
                    onOpenCard({ collectionGuid: warning.collectionGuid, scanId: warning.scanId })
                  }
                  className="truncate rounded-sm text-left font-medium text-foreground after:absolute after:inset-0 after:content-[''] group-hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {warning.cardName}
                </button>
                <span className="flex flex-wrap items-center gap-1 text-xs text-foreground/70">
                  {[warning.setCode?.toUpperCase(), warning.collectorNumber && `#${warning.collectorNumber}`]
                    .filter(Boolean)
                    .join(" ")}
                  {warning.isFoil && <FoilFinishBadge />}
                  {warning.condition && (
                    <Badge variant="outline">
                      {t(`pricingRules.conditions.${warning.condition}`, {
                        defaultValue: warning.condition,
                      })}
                    </Badge>
                  )}
                </span>
              </div>
            </TableCell>
            <TableCell className="text-right tabular-nums">
              <PriceChangePrice price={warning.previousPrice} currency={warning.currency} />
            </TableCell>
            <TableCell className="text-right font-medium tabular-nums">
              <PriceChangePrice price={warning.nextPrice} currency={warning.currency} />
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {warning.previousPrice === warning.nextPrice ? (
                t("priceWarnings.noChange")
              ) : (
                <PriceChangeAmount change={warning} />
              )}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              <PriceWarningSellPrice warning={warning} />
            </TableCell>
            {onMarkReviewed && (
              <TableCell className="text-right">
                <Button
                  variant="outline"
                  className="relative z-10"
                  disabled={isReviewing}
                  aria-label={t("priceWarnings.markCardReviewed", { name: warning.cardName })}
                  onClick={() => onMarkReviewed(warning)}
                >
                  <IconCheck />
                  {t("priceWarnings.markReviewed")}
                </Button>
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
