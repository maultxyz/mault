import { CardImage } from "@/components/card-image";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { RarityBadge } from "@/components/rarity-badge";
import { SkeletonStatus } from "@/components/skeleton-status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  PreviewCard,
  PreviewCardContent,
  PreviewCardTrigger,
} from "@/components/ui/preview-card";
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
import { FoilFinishBadge } from "@/features/cards/components/foil-finish-badge";
import { groupPrintingsBySet } from "@/features/cards/lib/card-printing-groups";
import { cardPrintingsQueryOptions } from "@/features/search/api/global-search";
import { usePriceSource } from "@/hooks/use-price-source";
import {
  CARD_PRINTING_PREVIEW_DELAY_MS,
  CARD_PRINTINGS_INITIAL_ROWS,
  CARD_PRINTINGS_MORE_ROWS,
  CARD_PRINTINGS_SKELETON_ROWS,
} from "@/lib/constants/cards";
import type {
  CardPrintingRowProps,
  CardPrintingsSectionProps,
} from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";
import { correctedScanFoilType, MISSING_PRICE_TEXT, rarityLabel } from "@magic-vault/shared";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

function CardPrintingRow({ printing, isCurrent, foilType, price, onSelect }: CardPrintingRowProps) {
  const { t } = useTranslation("cards");
  const { format } = usePriceSource();
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const setCode = printing.set.toUpperCase();
  const setName = printing.setName || setCode;
  const rarity = printing.rarity ? rarityLabel(printing.rarity) : "";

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
      <span className="flex min-w-0 items-center gap-1.5">
        <span className="truncate text-sm font-medium tabular-nums">
          {printing.collectorNumber ? `#${printing.collectorNumber}` : setCode}
        </span>
        {foilType && <FoilFinishBadge foilType={foilType} className="shrink-0" />}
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
              {t("cardPrintings.current")}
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
            aria-label={t("cardPrintings.select", {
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
      <TableCell className="text-right text-sm font-medium tabular-nums">
        {price == null ? MISSING_PRICE_TEXT : format(price)}
      </TableCell>
    </TableRow>
  );
}

export function CardPrintingsSection({
  card,
  game,
  finish,
  condition,
  onSelectPrinting,
}: CardPrintingsSectionProps) {
  const { t } = useTranslation("cards");
  const { priceOf } = usePriceSource();
  const [shownRowCount, setShownRowCount] = useState(CARD_PRINTINGS_INITIAL_ROWS);
  const printings = useInfiniteQuery({
    ...cardPrintingsQueryOptions(game, card.id),
    placeholderData: keepPreviousData,
  });

  if (printings.isPending) {
    return (
      <DetailSection title={t("cardPrintings.title")}>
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
      <DetailSection title={t("cardPrintings.title")}>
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
  const rows = groupPrintingsBySet(withCurrent, card.id).flatMap((group) => group.printings);
  const shownGroups = groupPrintingsBySet(rows.slice(0, shownRowCount), card.id);
  const canShowMore = shownRowCount < rows.length || printings.hasNextPage;

  const showMore = () => {
    const nextCount = shownRowCount + CARD_PRINTINGS_MORE_ROWS;
    setShownRowCount(nextCount);
    if (nextCount > rows.length && printings.hasNextPage) void printings.fetchNextPage();
  };

  return (
    <DetailSection title={t("cardPrintings.title")}>
      <div className="flex flex-col gap-2">
        <p className="text-xs text-foreground/70">
          {t("cardPrintings.description", { count: totalCount })}
        </p>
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
              {group.printings.map((printing) => {
                const foilType = correctedScanFoilType(printing, finish, game.gameKey);
                return (
                  <CardPrintingRow
                    key={printing.id}
                    printing={printing}
                    isCurrent={printing.id === card.id}
                    foilType={foilType}
                    price={priceOf(
                      printing,
                      { isFoil: foilType !== null, foilType, stamp: finish.stamp },
                      condition,
                    )}
                    onSelect={() => onSelectPrinting(printing)}
                  />
                );
              })}
            </TableBody>
          ))}
        </Table>
        {canShowMore && (
          <Button
            variant="outline"
            className="self-start"
            disabled={printings.isFetchingNextPage}
            onClick={showMore}
          >
            {t("cardPrintings.showMore")}
          </Button>
        )}
      </div>
    </DetailSection>
  );
}
