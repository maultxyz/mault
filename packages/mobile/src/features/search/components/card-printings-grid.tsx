import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, View } from "react-native";
import { CardTile } from "@/components/cards/card-tile";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { SectionHeader } from "@/components/ui/section-header";
import { Skeleton } from "@/components/ui/skeleton";
import { cardPrintingsQueryOptions } from "@/features/search/api/catalog-card-search";
import { usePanelWidth } from "@/hooks/use-panel-width";
import { usePricing } from "@/hooks/use-pricing";
import { OptionSheet } from "@/components/ui/option-sheet";
import { SelectField } from "@/components/ui/select-field";
import { cardTileArtSources } from "@/lib/card-art";
import { CARD_ASPECT_RATIO, CARD_GRID_GAP_X, CARD_GRID_GAP_Y } from "@/lib/constants/collections";
import {
  CARD_PRINTINGS_ALL_SETS,
  CARD_PRINTINGS_GRID_COLUMNS,
  CARD_PRINTINGS_SKELETON_TILES,
} from "@/lib/constants/search";
import { CARD_ART_RADIUS, SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { CardPrintingsGridProps } from "@/lib/interfaces/search";
import {
  availableCardFinishes,
  catalogPrintingLabel,
  MISSING_PRICE_TEXT,
  savedCardFinish,
  type PlayingCard,
} from "@magic-vault/shared";

export function CardPrintingsGrid({ game, openedCardId, selectedCardId, onSelect }: CardPrintingsGridProps) {
  const { t } = useTranslation();
  const pricing = usePricing();
  const panelWidth = usePanelWidth();
  const [setFilter, setSetFilter] = useState(CARD_PRINTINGS_ALL_SETS);
  const [isSetSheetOpen, setIsSetSheetOpen] = useState(false);
  const [loadsEveryPrinting, setLoadsEveryPrinting] = useState(false);
  const printingsQuery = useInfiniteQuery({
    ...cardPrintingsQueryOptions(game, openedCardId),
    placeholderData: keepPreviousData,
  });
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = printingsQuery;
  useEffect(() => {
    if (loadsEveryPrinting && hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [loadsEveryPrinting, hasNextPage, isFetchingNextPage, fetchNextPage]);
  const loadedPrintings = printingsQuery.data?.pages.flatMap((page) => page.cards) ?? [];
  const totalCount = printingsQuery.data?.pages[0]?.totalCount ?? 0;
  const setOptions = [
    ...new Map(
      loadedPrintings.map((printing) => {
        const setCode = printing.set.toUpperCase();
        return [setCode, { setCode, setName: printing.setName || setCode }] as const;
      }),
    ).values(),
  ].sort((a, b) => a.setName.localeCompare(b.setName));
  const countInSet = (setCode: string) =>
    loadedPrintings.filter((printing) => printing.set.toUpperCase() === setCode).length;
  const isFilteredBySet = setFilter !== CARD_PRINTINGS_ALL_SETS;
  const printings = isFilteredBySet
    ? loadedPrintings.filter((printing) => printing.set.toUpperCase() === setFilter)
    : loadedPrintings;
  const finishCaptions = (printing: PlayingCard) =>
    availableCardFinishes(printing, game?.gameKey).map((finish) => {
      const price = pricing.priceOf(printing, { ...finish, stamp: null });
      return t("search.printings.finishPrice", {
        finish: finish.foilType ?? t("search.printings.nonFoil"),
        price: price == null ? MISSING_PRICE_TEXT : pricing.format(price),
      });
    });
  const tileWidth =
    (panelWidth - SCREEN_GUTTER * 2 - CARD_GRID_GAP_X * (CARD_PRINTINGS_GRID_COLUMNS - 1)) / CARD_PRINTINGS_GRID_COLUMNS;

  if (printingsQuery.isSuccess && totalCount <= 1) return null;

  return (
    <View style={{ gap: SPACING.sm }}>
      <SectionHeader
        title={
          printingsQuery.isSuccess ? t("search.printings.titleWithCount", { count: totalCount }) : t("search.printings.title")
        }
      />
      {printingsQuery.isError ? (
        <Callout
          tone="destructive"
          title={t("search.printings.loadFailed")}
          action={
            <Button
              size="sm"
              variant="secondary"
              label={t("recovery.retry")}
              loading={printingsQuery.isFetching}
              onPress={() => void printingsQuery.refetch()}
          error={printingsQuery.error}
            />
          }
        />
      ) : printingsQuery.isPending ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ flexDirection: "row", flexWrap: "wrap", columnGap: CARD_GRID_GAP_X, rowGap: CARD_GRID_GAP_Y }}
        >
          {Array.from({ length: CARD_PRINTINGS_SKELETON_TILES }).map((_, index) => (
            <View key={index} style={{ width: tileWidth, gap: 6 }}>
              <Skeleton height={tileWidth / CARD_ASPECT_RATIO} radius={CARD_ART_RADIUS} />
              <Skeleton height={12} width="75%" />
              <Skeleton height={12} width="50%" />
              <Skeleton height={12} width="60%" />
              <Skeleton height={12} width="60%" />
            </View>
          ))}
        </View>
      ) : (
        <>
          {setOptions.length > 1 || hasNextPage ? (
            <SelectField
              label={t("search.printings.setFilter")}
              value={
                isFilteredBySet
                  ? (setOptions.find((option) => option.setCode === setFilter)?.setName ?? setFilter)
                  : t("search.printings.allSets")
              }
              placeholder={t("search.printings.allSets")}
              onPress={() => {
                setLoadsEveryPrinting(true);
                setIsSetSheetOpen(true);
              }}
            />
          ) : null}
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: CARD_GRID_GAP_X, rowGap: CARD_GRID_GAP_Y }}>
            {printings.map((printing) => {
              const label = catalogPrintingLabel(printing);
              return (
                <View key={printing.id} style={{ width: tileWidth, flexDirection: "row" }}>
                  <CardTile
                    name={printing.setName || printing.set.toUpperCase()}
                    caption={printing.collectorNumber ? `#${printing.collectorNumber}` : ""}
                    extraCaptions={finishCaptions(printing)}
                    {...cardTileArtSources(printing.image)}
                    isFoil={savedCardFinish(printing).isFoil}
                    foilType={savedCardFinish(printing).foilType}
                    selected={printing.id === selectedCardId}
                    onPress={() => {
                      if (printing.id === selectedCardId) return;
                      onSelect(printing);
                      AccessibilityInfo.announceForAccessibility(t("search.printings.selected", { printing: label }));
                    }}
                  />
                </View>
              );
            })}
          </View>
          {hasNextPage && !isFilteredBySet ? (
            <Button
              variant="secondary"
              label={t("search.printings.showMore")}
              loading={isFetchingNextPage}
              onPress={() => void fetchNextPage()}
            />
          ) : null}
        </>
      )}
      <OptionSheet
        visible={isSetSheetOpen}
        title={t("search.printings.setFilter")}
        options={[
          { value: CARD_PRINTINGS_ALL_SETS, label: t("search.printings.allSets") },
          ...setOptions.map((option) => ({
            value: option.setCode,
            label: t("search.printings.setOption", {
              set: option.setName,
              code: option.setCode,
              count: countInSet(option.setCode),
            }),
          })),
        ]}
        selected={[setFilter]}
        onSelect={(value) => {
          setSetFilter(value);
          setIsSetSheetOpen(false);
        }}
        onClose={() => setIsSetSheetOpen(false)}
      />
    </View>
  );
}
