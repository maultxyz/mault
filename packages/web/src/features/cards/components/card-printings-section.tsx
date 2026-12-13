import { CardImage } from "@/components/card-image";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { RarityBadge } from "@/components/rarity-badge";
import { SkeletonStatus } from "@/components/skeleton-status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  PreviewCard,
  PreviewCardContent,
  PreviewCardTrigger,
} from "@/components/ui/preview-card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DetailSection } from "@/features/cards/components/detail-section";
import { groupPrintingsBySet } from "@/features/cards/lib/card-printing-groups";
import { cardPrintingsQueryOptions } from "@/features/search/api/global-search";
import { usePriceSource } from "@/hooks/use-price-source";
import {
  CARD_PRINTING_PREVIEW_DELAY_MS,
  CARD_PRINTINGS_ALL_SETS,
  CARD_PRINTINGS_INITIAL_ROWS,
  CARD_PRINTINGS_MORE_ROWS,
  CARD_PRINTINGS_SKELETON_ROWS,
} from "@/lib/constants/cards";
import type {
  CardPrintingRowProps,
  CardPrintingsSectionProps,
} from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";
import {
  availableCardFinishes,
  catalogPrintingLabel,
  MISSING_PRICE_TEXT,
  rarityLabel,
  type PlayingCard,
} from "@magic-vault/shared";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";

function CardPrintingRow({
  printing,
  isCurrent,
  purpose,
  finishPrices,
  onSelect,
}: CardPrintingRowProps) {
  const { t } = useTranslation("cards");
  const { format } = usePriceSource();
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const setCode = printing.set.toUpperCase();
  const setName = printing.setName || setCode;
  const rarity = printing.rarity ? rarityLabel(printing.rarity) : "";
  const isBrowsing = purpose === "browse";

  const thumbnail = (
    <PreviewCard open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
      <PreviewCardTrigger
        delay={CARD_PRINTING_PREVIEW_DELAY_MS}
        closeDelay={0}
        render={<span className="relative z-10 block w-8 shrink-0" />}
      >
        <CardImage src={printing.image?.small} alt="" />
      </PreviewCardTrigger>
      <PreviewCardContent>
        <CardImage
          src={printing.image?.normal || printing.image?.small}
          placeholderSrc={printing.image?.small}
          alt={t("cardPrintings.previewAlt", { name: printing.name, set: setName })}
          className="w-64"
          loading="eager"
        />
      </PreviewCardContent>
    </PreviewCard>
  );

  const label = (
    <span className="flex min-w-0 flex-col">
      <span className="truncate text-sm font-medium tabular-nums">
        {printing.collectorNumber ? `#${printing.collectorNumber}` : setCode}
      </span>
      {rarity && (
        <span className="flex items-center gap-1 text-xs text-foreground/70">
          <RarityBadge rarity={printing.rarity} decorative />
          <span>{rarity}</span>
        </span>
      )}
    </span>
  );

  return (
    <TableRow
      aria-current={isCurrent ? "true" : undefined}
      className={cn("relative", !isCurrent && "hover:bg-foreground/6 focus-within:bg-foreground/6")}
    >
      <TableCell className="max-w-56">
        {isCurrent ? (
          <span className="flex items-center gap-2">
            {thumbnail}
            {label}
            <Badge variant="secondary" className="shrink-0">
              {isBrowsing ? t("cardPrintings.currentBrowse") : t("cardPrintings.current")}
            </Badge>
          </span>
        ) : (
          <button
            type="button"
            onClick={onSelect}
            onFocus={(event) => {
              if (event.currentTarget.matches(":focus-visible")) setIsPreviewOpen(true);
            }}
            onBlur={() => setIsPreviewOpen(false)}
            aria-label={t(isBrowsing ? "cardPrintings.selectBrowse" : "cardPrintings.select", {
              set: setName,
              number: printing.collectorNumber ?? "",
            })}
            className="flex w-full min-w-0 items-center gap-2 rounded-sm text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {thumbnail}
            {label}
          </button>
        )}
      </TableCell>
      <TableCell className="align-top">
        <dl className="flex flex-col items-end gap-0.5">
          {finishPrices.map((finishPrice) => (
            <div key={finishPrice.key} className="flex items-baseline gap-1.5">
              <dt className="text-xs text-foreground/70">{finishPrice.label}</dt>
              <dd className="text-sm font-medium tabular-nums">
                {finishPrice.price == null ? MISSING_PRICE_TEXT : format(finishPrice.price)}
              </dd>
            </div>
          ))}
        </dl>
      </TableCell>
    </TableRow>
  );
}

export function CardPrintingsSection({
  card,
  game,
  purpose,
  listedCardId = card.id,
  condition,
  onSelectPrinting,
}: CardPrintingsSectionProps) {
  const { t } = useTranslation("cards");
  const { priceOf } = usePriceSource();
  const setFilterId = useId();
  const [shownRowCount, setShownRowCount] = useState(CARD_PRINTINGS_INITIAL_ROWS);
  const [setFilter, setSetFilter] = useState(CARD_PRINTINGS_ALL_SETS);
  const [loadsEveryPrinting, setLoadsEveryPrinting] = useState(false);
  const [hasChosenPrinting, setHasChosenPrinting] = useState(false);
  const printings = useInfiniteQuery({
    ...cardPrintingsQueryOptions(game, listedCardId),
    placeholderData: keepPreviousData,
  });
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = printings;

  useEffect(() => {
    if (loadsEveryPrinting && hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [loadsEveryPrinting, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const isBrowsing = purpose === "browse";
  const title = isBrowsing ? t("cardPrintings.titleBrowse") : t("cardPrintings.title");

  if (printings.isPending) {
    return (
      <DetailSection title={title}>
        <SkeletonStatus className="flex flex-col gap-2">
          {Array.from({ length: CARD_PRINTINGS_SKELETON_ROWS }, (_, index) => (
            <Skeleton key={index} className="h-12 w-full" />
          ))}
        </SkeletonStatus>
      </DetailSection>
    );
  }

  if (printings.isError) {
    return (
      <DetailSection title={title}>
        <LoadErrorCallout
          message={t("cardPrintings.loadFailed")}
          onRetry={() => void printings.refetch()}
        />
      </DetailSection>
    );
  }

  const loaded = printings.data.pages.flatMap((page) => page.cards);
  const totalCount = printings.data.pages[0]?.totalCount ?? loaded.length;
  if (totalCount <= 1) return null;

  const withCurrent = loaded.some((printing) => printing.id === card.id)
    ? loaded
    : [card, ...loaded];
  const setGroups = groupPrintingsBySet(withCurrent, card.id);
  const setOptions = [...setGroups].sort((a, b) => a.setName.localeCompare(b.setName));
  const isFilteredBySet = setFilter !== CARD_PRINTINGS_ALL_SETS;
  const rows = setGroups
    .filter((group) => !isFilteredBySet || group.setCode === setFilter)
    .flatMap((group) => group.printings);
  const shownGroups = groupPrintingsBySet(rows.slice(0, shownRowCount), card.id);
  const canShowMore = shownRowCount < rows.length || (!isFilteredBySet && hasNextPage);
  const showsSetFilter = setGroups.length > 1 || hasNextPage;

  const showMore = () => {
    const nextCount = shownRowCount + CARD_PRINTINGS_MORE_ROWS;
    setShownRowCount(nextCount);
    if (nextCount > rows.length && hasNextPage) void fetchNextPage();
  };

  const chooseSet = (value: string) => {
    setSetFilter(value);
    setShownRowCount(CARD_PRINTINGS_INITIAL_ROWS);
  };

  const finishPricesOf = (printing: PlayingCard) =>
    availableCardFinishes(printing, game.gameKey).map((finish) => ({
      key: finish.foilType ?? "",
      label: finish.foilType ?? t("cardPrintings.nonFoil"),
      price: priceOf(printing, { ...finish, stamp: null }, condition),
    }));

  return (
    <DetailSection title={title}>
      <div className="flex flex-col gap-2">
        {isBrowsing && (
          <p role="status" className="sr-only">
            {hasChosenPrinting
              ? t("cardPrintings.selectedBrowse", { printing: catalogPrintingLabel(card) })
              : ""}
          </p>
        )}
        <div className="flex flex-wrap items-end justify-between gap-2">
          <p className="min-w-48 flex-1 text-xs text-foreground/70">
            {isBrowsing
              ? t("cardPrintings.descriptionBrowse", { count: totalCount })
              : t("cardPrintings.description", { count: totalCount })}
          </p>
          {showsSetFilter && (
            <div className="flex flex-col gap-1.5 max-md:w-full">
              <Label htmlFor={setFilterId}>{t("cardPrintings.setFilter")}</Label>
              <Select
                value={setFilter}
                onValueChange={(value) => chooseSet(value as string)}
                onOpenChange={(open) => {
                  if (open) setLoadsEveryPrinting(true);
                }}
              >
                <SelectTrigger id={setFilterId} className="w-56 max-md:w-full">
                  <SelectValue>
                    {isFilteredBySet
                      ? (setGroups.find((group) => group.setCode === setFilter)?.setName ??
                        setFilter)
                      : t("cardPrintings.allSets")}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={CARD_PRINTINGS_ALL_SETS}>
                    {t("cardPrintings.allSets")}
                  </SelectItem>
                  {setOptions.map((group) => (
                    <SelectItem key={group.setCode} value={group.setCode}>
                      {t("cardPrintings.setOption", {
                        set: group.setName,
                        code: group.setCode,
                        count: group.printings.length,
                      })}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("cardPrintings.columns.printing")}</TableHead>
              <TableHead className="text-right">{t("cardPrintings.columns.price")}</TableHead>
            </TableRow>
          </TableHeader>
          {shownGroups.map((group) => (
            <TableBody key={group.setCode}>
              <TableRow className="bg-foreground/6 hover:bg-foreground/6">
                <TableHead scope="colgroup" colSpan={2} className="h-auto py-1.5">
                  <span className="flex min-w-0 items-baseline gap-1.5">
                    <span className="truncate text-sm font-semibold text-foreground" title={group.setName}>
                      {group.setName}
                    </span>
                    {group.setName !== group.setCode && (
                      <span className="shrink-0 text-xs font-semibold uppercase text-foreground/70">
                        {group.setCode}
                      </span>
                    )}
                  </span>
                </TableHead>
              </TableRow>
              {group.printings.map((printing) => (
                <CardPrintingRow
                  key={printing.id}
                  printing={printing}
                  isCurrent={printing.id === card.id}
                  purpose={purpose}
                  finishPrices={finishPricesOf(printing)}
                  onSelect={() => {
                    setHasChosenPrinting(true);
                    onSelectPrinting(printing);
                  }}
                />
              ))}
            </TableBody>
          ))}
        </Table>
        {canShowMore && (
          <Button
            variant="outline"
            className="self-start"
            disabled={isFetchingNextPage}
            onClick={showMore}
          >
            {t("cardPrintings.showMore")}
          </Button>
        )}
      </div>
    </DetailSection>
  );
}
