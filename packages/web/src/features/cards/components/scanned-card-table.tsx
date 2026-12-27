import { useShowsMatchConfidence } from "@/features/cards/api/use-shows-match-confidence";
import { FoilFinishBadge } from "@/features/cards/components/foil-finish-badge";
import { CardImage } from "@/components/card-image";
import { CardImagePreview } from "@/components/card-image-preview";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { BinLocationDiagram } from "@/features/bins/components/bin-location-diagram";
import { ReviewStatusIcon } from "@/features/cards/components/review-status-icon";
import { StorageLocationBadge } from "@/features/cards/components/storage-location-badge";
import { MarketplaceListedBadges } from "@/features/cards/components/marketplace-listed-badge";
import { useListSellPrices } from "@/features/business/api/use-list-sell-prices";
import { useOffersPhonePricing } from "@/features/business/api/use-offers-phone-pricing";
import { ListSellPrice } from "@/features/business/components/list-sell-price";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { useShiftClick } from "@/hooks/use-shift-click";
import { usePriceSource } from "@/hooks/use-price-source";
import type { ScannedCardTableProps } from "@/lib/interfaces/cards";
import { cn, matchPercent as getMatchPercent } from "@/lib/utils";
import { IconDownload } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useRarityGameKey } from "@/hooks/use-rarity-game-key";
import { raritySwatch } from "@/lib/card-swatches";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { needsTokenBackChoice, rarityLabel, unresolvedFinishOptions } from "@magic-vault/shared";
import { modifierClickSelectHandlers } from "@/lib/modifier-click-select";
import { formatMatchPercent, isConfidentMatchPercent } from "@/lib/match-percent";

export function ScannedCardTable({
  rows,
  showQuantity = false,
  showBinLocation = true,
  stickyHeaderTop,
  onOpen,
  onToggleSelect,
  onTogglePageSelect,
}: ScannedCardTableProps) {
  const { t } = useTranslation("cards");
  const { priceOf, format } = usePriceSource();
  const rarityGameKey = useRarityGameKey();
  const showsMatchConfidence = useShowsMatchConfidence();
  const showsFinishPrompts = useFeatureFlag("finishChoicePrompts");
  const showsTokenBackPrompts = useFeatureFlag("tokenBackChoices");
  const { onMouseDown: onSelectMouseDown, consumeShift } = useShiftClick();
  const selectable = !!onToggleSelect;
  const selectedCount = rows.filter((row) => row.isSelected).length;
  const allSelected = rows.length > 0 && selectedCount === rows.length;
  const someSelected = selectedCount > 0 && !allSelected;
  const isMobile = useIsMobile();
  const offersSellPrices = useOffersPhonePricing({ onDesktop: true });
  const { showsSellPrices, sellPriceOf } = useListSellPrices(
    offersSellPrices ? rows.map((row) => row.scanId) : [],
  );

  return (
    <Table stickyHeaderTop={stickyHeaderTop}>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          {selectable && (
            <TableHead className="w-8">
              {onTogglePageSelect && (
                <Checkbox
                  aria-label={t("scannedCardTable.selectPage")}
                  checked={allSelected}
                  indeterminate={someSelected}
                  onCheckedChange={onTogglePageSelect}
                />
              )}
            </TableHead>
          )}
          <TableHead className="w-10">
            <span className="sr-only">{t("scannedCardTable.image")}</span>
          </TableHead>
          <TableHead>{t("scannedCardTable.name")}</TableHead>
          <TableHead className="hidden sm:table-cell">
            {t("scannedCardTable.set")}
          </TableHead>
          <TableHead className="hidden md:table-cell">
            {t("scannedCardTable.rarity")}
          </TableHead>
          {showQuantity && (
            <TableHead className="text-right">
              {t("scannedCardTable.quantity")}
            </TableHead>
          )}
          {showsMatchConfidence && (
            <TableHead className="text-right">
              {t("scannedCardTable.match")}
            </TableHead>
          )}
          <TableHead>{t("scannedCardTable.bin")}</TableHead>
          <TableHead className="text-right">
            {t("scannedCardTable.price")}
          </TableHead>
          {showsSellPrices && (
            <TableHead className="hidden text-right md:table-cell">
              {t("scannedCardTable.sellPrice")}
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => {
          const { card } = row;
          const matchPercent =
            card.distance != null ? getMatchPercent(card) : 0;
          const displayPrice = priceOf(
            card,
            { isFoil: row.isFoil, foilType: row.foilType, stamp: row.stamp },
            row.condition,
          );
          const rarityText = rarityLabel(card.rarity);

          return (
            <TableRow
              key={row.scanId}
              data-state={row.isSelected ? "selected" : undefined}
              {...modifierClickSelectHandlers(
                onToggleSelect &&
                  ((shiftKey) => onToggleSelect(row, { shiftKey })),
              )}
              onClick={onOpen ? () => onOpen(row) : undefined}
              className={cn(onOpen && "cursor-pointer")}
            >
              {onToggleSelect && (
                <TableCell
                  onClick={(e) => e.stopPropagation()}
                  onMouseDown={onSelectMouseDown}
                >
                  <Checkbox
                    aria-label={t("scannedCardTable.selectRow", {
                      name: card.name,
                    })}
                    checked={!!row.isSelected}
                    onCheckedChange={() =>
                      onToggleSelect(row, { shiftKey: consumeShift() })
                    }
                  />
                </TableCell>
              )}
              <TableCell>
                <CardImagePreview image={card.image} name={card.name} className="w-fit">
                  <span className="relative block h-10 aspect-[2.5/3.5] overflow-hidden rounded-sm">
                    <CardImage src={card.image?.small || card.image?.normal} alt="" />
                  </span>
                </CardImagePreview>
              </TableCell>
              <TableCell className="max-w-64">
                <div className="flex min-w-0 items-center gap-1.5">
                  {onOpen ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpen(row);
                      }}
                      className="truncate rounded-sm text-left font-medium hover:underline focus-visible:underline outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    >
                      {card.name}
                    </button>
                  ) : (
                    <span className="truncate font-medium">{card.name}</span>
                  )}
                  <ReviewStatusIcon
                    hasAlternatives={row.hasAlternatives}
                    lowConfidenceMatch={row.lowConfidenceMatch}
                    wasCorrected={row.wasCorrected}
                    isReviewed={row.isReviewed}
                  />
                  {row.isFoil && (
                    <FoilFinishBadge foilType={row.foilType} className="shrink-0" />
                  )}
                  {showsFinishPrompts &&
                    unresolvedFinishOptions(card, row).length > 0 && (
                      <Badge variant="warning" className="shrink-0">
                        {t("finishChoice.badge")}
                      </Badge>
                    )}
                  {showsTokenBackPrompts &&
                    needsTokenBackChoice({
                      card,
                      stamp: row.stamp,
                      reviewed: row.isReviewed,
                    }) && (
                      <Badge variant="warning" className="shrink-0">
                        {t("tokenBack.badge")}
                      </Badge>
                    )}
                  {row.isDownloaded && (
                    <span
                      className="shrink-0"
                      title={t("downloaded")}
                      role="img"
                      aria-label={t("downloaded")}
                    >
                      <IconDownload className="size-3.5 text-foreground/70" />
                    </span>
                  )}
                  <MarketplaceListedBadges
                    listings={row.marketplaceListings}
                    isReadyToList={row.isReadyToList}
                    isCompact
                  />
                </div>
              </TableCell>
              <TableCell
                className="hidden sm:table-cell text-xs text-foreground/70"
                title={card.setName}
              >
                {card.set.toUpperCase()} #
                {card.collectorNumber}
              </TableCell>
              <TableCell className="hidden md:table-cell text-xs">
                <div className="flex items-center gap-1.5">
                  <div
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: raritySwatch(card.rarity, rarityGameKey).bg }}
                  />
                  <span className="text-foreground/70">{rarityText}</span>
                </div>
              </TableCell>
              {showQuantity && (
                <TableCell className="text-right text-xs tabular-nums">
                  {row.quantity}
                </TableCell>
              )}
              {showsMatchConfidence && (
                <TableCell className="text-right">
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Badge
                          variant={isConfidentMatchPercent(matchPercent) ? "outline" : "destructive"}
                          className="tabular-nums"
                        >
                          {formatMatchPercent(matchPercent)}
                        </Badge>
                      }
                    />
                    <TooltipContent>
                      {t("scannedCardItem.matchTooltip")}
                    </TooltipContent>
                  </Tooltip>
                </TableCell>
              )}
              <TableCell className="max-w-48">
                {row.storageLocation && (
                  <StorageLocationBadge location={row.storageLocation} />
                )}
                {!row.storageLocation && row.binNumber != null && !showBinLocation && (
                  <Badge variant="secondary">
                    {t("scannedCardItem.bin", { number: row.binNumber })}
                  </Badge>
                )}
                {!row.storageLocation && row.binNumber != null && showBinLocation && (
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Badge variant="secondary">
                          {t("scannedCardItem.bin", { number: row.binNumber })}
                        </Badge>
                      }
                    />
                    <TooltipContent side="top" className="p-0">
                      <BinLocationDiagram binNumber={row.binNumber} />
                    </TooltipContent>
                  </Tooltip>
                )}
              </TableCell>
              <TableCell className="text-right text-xs font-medium tabular-nums">
                {displayPrice != null ? format(displayPrice) : "-"}
                {isMobile && offersSellPrices && showsSellPrices && (
                  <span className="block font-normal text-foreground/70">
                    {t("scannedCardTable.sellPrice")} <ListSellPrice sellPrice={sellPriceOf(row.scanId)} />
                  </span>
                )}
              </TableCell>
              {showsSellPrices && (
                <TableCell className="hidden text-right text-xs font-medium tabular-nums md:table-cell">
                  <ListSellPrice sellPrice={sellPriceOf(row.scanId)} />
                </TableCell>
              )}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
