import { CardThumbnail } from "@/components/card-thumbnail";
import { MissingPrice } from "@/components/missing-price";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FoilFinishBadge } from "@/features/cards/components/foil-finish-badge";
import { OrderRefLabel } from "@/features/business/components/order-ref-label";
import {
  pickWalkPlaceTitle,
  pickWalkSpotLabel,
} from "@/features/business/lib/pick-walk-labels";
import { useConditionScale } from "@/hooks/use-condition-scale";
import { usePriceSource } from "@/hooks/use-price-source";
import type { OrderLineCardsProps } from "@/lib/interfaces/business";
import {
  orderLineConditionGrade,
  orderLineLabel,
  orderRefsOf,
  pickOrderGroups,
  type PullSheetEntry,
} from "@magic-vault/shared";
import {
  IconAlertTriangle,
  IconCircleCheckFilled,
  IconDots,
  IconReplace,
  IconTrash,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function OrderLineCards({
  order,
  pickedScanIds,
  canAct,
  onFindSubstitute,
  onRemoveLine,
}: OrderLineCardsProps) {
  const { t } = useTranslation("business");
  const { format } = usePriceSource();
  const conditionScale = useConditionScale();
  const isOpen = order.status === "open";
  const copiesByLine = new Map<number, PullSheetEntry[]>();
  for (const entry of order.pullSheet) {
    copiesByLine.set(entry.lineIndex, [...(copiesByLine.get(entry.lineIndex) ?? []), entry]);
  }
  const showOrderGroups = orderRefsOf(order.lines).length > 0;
  const groups = pickOrderGroups(order.lines, order.pullSheet, order.orderBins);

  return (
    <div className="flex flex-col gap-3">
      {groups.map((group) => (
        <section key={group.orderRef ?? ""} className="flex flex-col gap-1.5">
          {showOrderGroups && (
            <h3 className="text-sm font-medium">
              <OrderRefLabel orderRef={group.orderRef} binNumber={group.binNumber} />
            </h3>
          )}
          <ul className="flex flex-col divide-y divide-border rounded-card border bg-card px-3">
            {group.lineIndexes.map((index) => {
              const line = order.lines[index];
              const copies = copiesByLine.get(index) ?? [];
              const firstCopy = copies[0];
              const pickedCount = isOpen
                ? copies.filter((entry) => pickedScanIds.has(entry.scanId)).length
                : line.picked.length;
              const isShort = isOpen && line.allocations.length < line.quantity;
              const isDone = isOpen && line.quantity > 0 && pickedCount >= line.quantity;
              const name = line.name || orderLineLabel(line);
              const printing = [
                (line.setCode ?? line.setName)?.toUpperCase(),
                line.collectorNumber ? `#${line.collectorNumber}` : null,
                orderLineConditionGrade(line, conditionScale),
                line.language?.toUpperCase(),
              ]
                .filter(Boolean)
                .join(" · ");
              return (
                <li key={index} className="flex items-start gap-3 py-2.5">
                  <CardThumbnail image={firstCopy?.card.image} previewName={name} className="w-10" />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div className="flex items-baseline gap-2">
                      <p className="min-w-0 flex-1 truncate text-sm font-medium">{name}</p>
                      <span className="shrink-0 text-sm font-medium tabular-nums">
                        {line.unitPrice == null ? <MissingPrice /> : format(line.unitPrice)}
                      </span>
                    </div>
                    {(printing || line.isFoil) && (
                      <div className="flex min-w-0 items-center gap-1.5 text-xs text-foreground/70">
                        {printing && <span className="truncate">{printing}</span>}
                        {line.isFoil && <FoilFinishBadge />}
                      </div>
                    )}
                    {firstCopy && (
                      <p className="truncate text-xs font-medium text-primary">
                        {`${pickWalkPlaceTitle(firstCopy, t)}, ${pickWalkSpotLabel(firstCopy, t)}`}
                        {copies.length > 1 &&
                          ` ${t("orders.lineCards.moreSpots", { count: copies.length - 1 })}`}
                      </p>
                    )}
                    <p className="flex items-center gap-1 text-xs tabular-nums text-foreground/70">
                      {isDone && (
                        <IconCircleCheckFilled aria-hidden className="size-3.5 text-success-foreground" />
                      )}
                      {isShort && (
                        <IconAlertTriangle aria-hidden className="size-3.5 text-warning-foreground" />
                      )}
                      <span>
                        {isOpen
                          ? t("orders.orderPickedCount", { picked: pickedCount, quantity: line.quantity })
                          : t("orders.orderCardCount", { count: line.quantity })}
                      </span>
                      {isShort && (
                        <span className="text-warning-foreground">
                          {` · ${t("orders.inStockCount", { count: line.allocations.length })}`}
                        </span>
                      )}
                    </p>
                  </div>
                  {canAct && (
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon"
                            className="shrink-0 self-center"
                            aria-label={t("orders.lineActions", { name })}
                          />
                        }
                      >
                        <IconDots />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {isShort && (
                          <>
                            <DropdownMenuItem onClick={() => onFindSubstitute(index)}>
                              <IconReplace />
                              {t("orders.substitutes.find")}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                          </>
                        )}
                        <DropdownMenuItem variant="destructive" onClick={() => onRemoveLine(index)}>
                          <IconTrash />
                          {t("orders.removeFromPick")}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
