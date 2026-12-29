import { Callout } from "@/components/callout";
import { CardImage } from "@/components/card-image";
import { ScanPhoto } from "@/components/scan-photo";
import { EmptyState } from "@/components/empty-state";
import { MobileListRow } from "@/components/mobile-list-row";
import { MobileSwipeRowActions } from "@/components/mobile-swipe-row-actions";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { NativeSelect } from "@/components/ui/native-select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CardCorrectionSearch } from "@/features/cards/components/card-correction-search";
import { CreateCollectionDialog } from "@/features/collections/components/create-collection-dialog";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { gamesQueryOptions } from "@/features/games/api/games";
import { useOrg } from "@/features/companies/api/use-organization";
import { useScanPile } from "@/features/scanner/api/use-scan-pile";
import { useScanPileFiling } from "@/features/scanner/api/use-scan-pile-filing";
import { rememberScanPileCollection } from "@/features/scanner/lib/scan-pile-store";
import { MobileScanOptionSheet } from "@/features/scanner/components/mobile-scan-option-sheet";
import { ScanPileExportMenu } from "@/features/scanner/components/scan-pile-export-menu";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { usePriceSource } from "@/hooks/use-price-source";
import { MOBILE_LIST_CLASS, MOBILE_NAV_SCROLL_PADDING_CLASS, MOBILE_SCAN_PATH } from "@/lib/constants/nav";
import { NO_STORAGE_LOCATION_OPTION_VALUE, NOT_FOIL_OPTION_VALUE } from "@/lib/constants/scanner";
import { catalogCardPath } from "@/lib/constants/search";
import type { CreateCollectionPrefill } from "@/lib/interfaces/collections";
import type { ScanPileFilingGroup } from "@/lib/interfaces/scanner";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  CARD_SEARCH_ALL_LANGUAGES,
  correctedScanPileCard,
  defaultCatalogLangOf,
  LANGUAGE_LABELS,
  scanPileAlternativeKey,
  scanPileGroupKey,
  scanFinishChoices,
  scanPileCardWithFinish,
  summarizeScanPileGroups,
  swappedScanPileCard,
  type PlayingCard,
  type ScanPileCard,
} from "@magic-vault/shared";
import {
  IconAlbum,
  IconBox,
  IconCards,
  IconDots,
  IconPlus,
  IconSearch,
  IconSparkles,
  IconTrash,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate } from "react-router-dom";

export default function ScanPilePage() {
  const { t } = useTranslation("scanner");
  const { t: tCommon } = useTranslation("common");
  const hasSwipeActions = useFeatureFlag("scanPileSwipeActions");
  const hasFinishChoice = useFeatureFlag("scanPileFinish");
  const hasExport = useFeatureFlag("scanPileExport");
  const isMobile = useIsMobile();
  const { activeOrg } = useOrg();
  const scanPile = useScanPile();
  const filing = useScanPileFiling(scanPile);
  const { priceOf, format } = usePriceSource();
  const { data: games = [] } = useQuery(gamesQueryOptions);
  const [choosingGroupKey, setChoosingGroupKey] = useState<string | null>(null);
  const [choosingLocation, setChoosingLocation] = useState(false);
  const [openCardScanId, setOpenCardScanId] = useState<string | null>(null);
  const [choosingFinishScanId, setChoosingFinishScanId] = useState<string | null>(null);
  const [correctingScanId, setCorrectingScanId] = useState<string | null>(null);
  const [chosenCorrectionGameKey, setChosenCorrectionGameKey] = useState<string | null>(null);
  const [collectionPrefill, setCollectionPrefill] = useState<CreateCollectionPrefill | null>(null);

  if (!isMobile) return <Navigate to="/app" replace />;

  const languageName = (lang: string) =>
    lang === CARD_SEARCH_ALL_LANGUAGES ? t("scanPile.allLanguages") : (LANGUAGE_LABELS[lang] ?? lang);
  const gameName = (gameKey: string) => games.find((game) => game.key === gameKey)?.name ?? gameKey;
  const finishChoicesOf = (card: ScanPileCard | null) =>
    hasFinishChoice && card
      ? scanFinishChoices(card.card, games.find((game) => game.key === card.gameKey)?.foilTypes ?? [], card.foilType)
      : null;
  const finishLabel = (card: ScanPileCard) => card.foilType ?? t("scanPile.nonFoil");
  const cards = scanPile.cards;
  const pileValue = cards.reduce<number | null>((sum, card) => {
    const price = priceOf(card.card, { isFoil: card.isFoil, foilType: card.foilType, stamp: card.stamp }, card.condition);
    return price == null ? sum : (sum ?? 0) + price;
  }, null);
  const summary =
    pileValue != null
      ? t("scanPile.summaryWithValue", { count: cards.length, value: format(pileValue) })
      : t("scanPile.summary", { count: cards.length });
  const usesSeveralGroups = filing.groups.length > 1;
  const pileMix = summarizeScanPileGroups(filing.groups);
  const activeGames = games.filter((game) => game.isActive);
  const newCollectionName = (game: string, lang: string) =>
    t("scanPile.newCollectionName", { game, language: languageName(lang) });
  const choosingGroup =
    filing.groups.find((group) => scanPileGroupKey(group.gameKey, group.lang) === choosingGroupKey) ?? null;
  const openCard = cards.find((card) => card.scanId === openCardScanId) ?? null;
  const correctingCard = cards.find((card) => card.scanId === correctingScanId) ?? null;
  const correctionGameKey = chosenCorrectionGameKey ?? correctingCard?.gameKey ?? "";
  const closeCorrection = () => {
    setCorrectingScanId(null);
    setChosenCorrectionGameKey(null);
  };
  const choosingFinishCard = cards.find((card) => card.scanId === choosingFinishScanId) ?? null;
  const choosingFinishChoices = finishChoicesOf(choosingFinishCard);
  const storageLocationName =
    filing.storageLocations.find((location) => location.guid === filing.storageLocationGuid)?.name ??
    t("scanPile.noStorageLocation");

  const groupTitle = (group: ScanPileFilingGroup) =>
    t("scanPile.groupTitle", {
      count: group.cards.length,
      game: gameName(group.gameKey),
      language: languageName(group.lang),
    });

  const removeCard = (card: ScanPileCard) => {
    setOpenCardScanId(null);
    const removed = scanPile.remove([card.scanId]);
    toast.success(t("scanPile.removed", { name: card.card.name }), {
      action: { label: t("scanPile.undo"), onClick: () => scanPile.restore(removed) },
    });
  };

  const correctCard = (card: ScanPileCard, chosen: PlayingCard) => {
    closeCorrection();
    scanPile.replace(card.scanId, correctedScanPileCard(card, chosen, correctionGameKey));
    toast.success(t("scanPile.swapped", { name: chosen.name }));
  };

  const fileTheCards = async () => {
    const result = await filing.file();
    if (!result.stopReason) {
      toast.success(t("scanPile.filed", { count: result.filedScanIds.length }));
      return;
    }
    const showToast = result.stopReason === "collectionUnavailable" ? toast.success : toast.error;
    showToast(t("scanPile.filedPartialTitle", { count: result.filedScanIds.length }), {
      description: t(`scanPile.stopReasons.${result.stopReason}`),
    });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <MobilePageHeader
        title={t("scanPile.title")}
        subtitle={summary}
        backTo={MOBILE_SCAN_PATH}
        actions={
          hasExport && cards.length > 0 ? (
            <ScanPileExportMenu cards={cards} disabled={filing.progress != null} />
          ) : undefined
        }
      />
      <div className={cn("flex min-h-0 w-full flex-1 flex-col gap-4 p-4", MOBILE_NAV_SCROLL_PADDING_CLASS)}>
        {cards.length === 0 ? (
          <EmptyState icon={IconCards} title={t("scanPile.emptyTitle")} description={t("scanPile.emptyDescription")} />
        ) : (
          <>
            {pileMix.mix && (
              <Callout
                title={t(`scanPile.mixedPile.${pileMix.mix}`, { gameCount: pileMix.gameCount, languageCount: pileMix.languageCount })}
              >
                {t("scanPile.severalGroupsDescription")}
              </Callout>
            )}
            <div className={MOBILE_LIST_CLASS}>
              {filing.groups.map((group) => (
                <MobileListRow
                  key={scanPileGroupKey(group.gameKey, group.lang)}
                  icon={<IconAlbum />}
                  label={usesSeveralGroups ? groupTitle(group) : t("scanPile.collection")}
                  value={
                    group.collections.find((collection) => collection.guid === group.collectionGuid)?.name ??
                    t("scanPile.chooseCollection")
                  }
                  disabled={filing.progress != null}
                  onClick={() => setChoosingGroupKey(scanPileGroupKey(group.gameKey, group.lang))}
                />
              ))}
              {filing.canStore && filing.storageLocations.length > 0 && (
                <MobileListRow
                  icon={<IconBox />}
                  label={t("scanPile.storageLocation")}
                  value={storageLocationName}
                  disabled={filing.progress != null}
                  onClick={() => setChoosingLocation(true)}
                />
              )}
            </div>
            <div role="status" aria-live="polite" className="flex flex-col gap-2">
              {filing.progress && (
                <>
                  <p className="text-sm font-medium tabular-nums">
                    {t("scanPile.filingProgress", {
                      filed: filing.progress.filed,
                      total: filing.progress.total,
                    })}
                  </p>
                  <Progress
                    value={filing.progress.filed}
                    max={filing.progress.total}
                    aria-label={t("scanPile.filingProgress", {
                      filed: filing.progress.filed,
                      total: filing.progress.total,
                    })}
                  />
                </>
              )}
            </div>
            <Button disabled={!filing.canFile} onClick={() => void fileTheCards()}>
              {t("scanPile.file", { count: filing.readyCardCount || cards.length })}
            </Button>
            <section className="flex flex-col gap-2" aria-labelledby="scan-pile-cards-heading">
              <h2 id="scan-pile-cards-heading" className="font-heading text-sm font-semibold">
                {t("scanPile.cardsHeading", { count: cards.length })}
              </h2>
              <div className={MOBILE_LIST_CLASS}>
                {cards.map((card) => (
                  <MobileSwipeRowActions
                    key={card.scanId}
                    disabled={!hasSwipeActions || filing.progress != null}
                    actions={[
                      {
                        label: tCommon("a11y.moreActions"),
                        icon: <IconDots aria-hidden className="size-5" />,
                        onClick: () => setOpenCardScanId(card.scanId),
                      },
                      {
                        label: t("scanPile.remove"),
                        icon: <IconTrash aria-hidden className="size-5" />,
                        destructive: true,
                        onClick: () => removeCard(card),
                      },
                    ]}
                  >
                    <MobileListRow
                      label={card.card.name}
                      description={[
                        card.card.setName,
                        pileMix.gameCount > 1 ? gameName(card.gameKey) : null,
                        pileMix.languageCount > 1 ? languageName(card.lang) : null,
                        hasFinishChoice ? card.foilType : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                      leading={
                        <span className="relative block aspect-[5/7] w-9 shrink-0 overflow-hidden rounded-sm">
                          {card.card.image?.small || card.card.image?.normal ? (
                            <CardImage
                              src={card.card.image?.small || card.card.image?.normal}
                              alt={card.card.name}
                              className="absolute inset-0"
                            />
                          ) : (
                            <ScanPhoto src={card.capturedImageUrl} alt={card.card.name} className="absolute inset-0" />
                          )}
                        </span>
                      }
                      disabled={filing.progress != null}
                      onClick={() => setOpenCardScanId(card.scanId)}
                    />
                  </MobileSwipeRowActions>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
      <MobileScanOptionSheet
        open={choosingGroup != null}
        onOpenChange={(open) => {
          if (!open) setChoosingGroupKey(null);
        }}
        title={choosingGroup ? groupTitle(choosingGroup) : t("scanPile.chooseCollection")}
        options={(choosingGroup?.collections ?? []).map((collection) => ({
          value: collection.guid,
          label: collection.name,
        }))}
        selectedValue={choosingGroup?.collectionGuid}
        emptyText={t("scanPile.noMatchingCollections")}
        onSelect={(collectionGuid) => {
          if (choosingGroup) filing.setCollectionGuid(choosingGroup.gameKey, choosingGroup.lang, collectionGuid);
        }}
        footer={
          choosingGroup && (
            <Button
              variant="outline"
              onClick={() => {
                setChoosingGroupKey(null);
                setCollectionPrefill({
                  gameKey: choosingGroup.gameKey,
                  lang: choosingGroup.lang,
                  name: newCollectionName(gameName(choosingGroup.gameKey), choosingGroup.lang),
                  nameForLanguage: newCollectionName,
                });
              }}
            >
              <IconPlus />
              {t("scanPile.newCollection")}
            </Button>
          )
        }
      />
      <MobileScanOptionSheet
        open={choosingLocation}
        onOpenChange={setChoosingLocation}
        title={t("scanPile.storageLocation")}
        options={[
          { value: NO_STORAGE_LOCATION_OPTION_VALUE, label: t("scanPile.noStorageLocation") },
          ...filing.storageLocations.map((location) => ({ value: location.guid, label: location.name })),
        ]}
        selectedValue={filing.storageLocationGuid ?? NO_STORAGE_LOCATION_OPTION_VALUE}
        onSelect={(value) =>
          filing.setStorageLocationGuid(value === NO_STORAGE_LOCATION_OPTION_VALUE ? null : value)
        }
      />
      <MobileScanOptionSheet
        open={openCard != null}
        onOpenChange={(open) => {
          if (!open) setOpenCardScanId(null);
        }}
        title={openCard?.card.name ?? ""}
        description={t("scanPile.swapDescription")}
        options={(openCard?.alternativeMatches ?? []).map((alternative) => ({
          value: scanPileAlternativeKey(alternative),
          label: alternative.name,
          description: [alternative.setName, alternative.lang ? languageName(alternative.lang) : null]
            .filter(Boolean)
            .join(" · "),
        }))}
        emptyText={t("scanPile.noAlternatives")}
        onSelect={(alternativeKey) => {
          if (!openCard) return;
          const swapped = swappedScanPileCard(openCard, alternativeKey);
          if (!swapped?.card) return;
          scanPile.replace(openCard.scanId, swapped);
          toast.success(t("scanPile.swapped", { name: swapped.card.name }));
        }}
        footer={
          openCard && (
            <>
              {finishChoicesOf(openCard) && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setOpenCardScanId(null);
                    setChoosingFinishScanId(openCard.scanId);
                  }}
                >
                  <IconSparkles />
                  {t("scanPile.finishButton", { finish: finishLabel(openCard) })}
                </Button>
              )}
              <Button
                variant="secondary"
                onClick={() => {
                  setOpenCardScanId(null);
                  setCorrectingScanId(openCard.scanId);
                }}
              >
                <IconSearch />
                {t("scanPile.searchForCard")}
              </Button>
              <Button
                variant="secondary"
                render={<Link to={catalogCardPath(openCard.gameKey, openCard.card.id, "")} />}
              >
                {t("scanPile.cardDetails")}
              </Button>
              <Button variant="destructive" onClick={() => removeCard(openCard)}>
                {t("scanPile.remove")}
              </Button>
            </>
          )
        }
      />
      <MobileScanOptionSheet
        open={choosingFinishChoices != null}
        onOpenChange={(open) => {
          if (!open) setChoosingFinishScanId(null);
        }}
        title={t("scanPile.finish")}
        description={choosingFinishCard?.card.name}
        options={[
          ...(choosingFinishChoices?.allowsNonFoil ? [{ value: NOT_FOIL_OPTION_VALUE, label: t("scanPile.nonFoil") }] : []),
          ...(choosingFinishChoices?.foilTypes ?? []).map((foilType) => ({ value: foilType, label: foilType })),
        ]}
        selectedValue={choosingFinishCard?.foilType ?? NOT_FOIL_OPTION_VALUE}
        onSelect={(value) => {
          if (choosingFinishCard) {
            scanPile.replace(choosingFinishCard.scanId, scanPileCardWithFinish(value === NOT_FOIL_OPTION_VALUE ? null : value));
          }
          setChoosingFinishScanId(null);
        }}
      />
      <Dialog
        drawerOnMobile={false}
        open={correctingCard != null}
        onOpenChange={(open) => {
          if (!open) closeCorrection();
        }}
      >
        <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-4 overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("scanPile.searchForCard")}</DialogTitle>
            {correctingCard && <DialogDescription>{correctingCard.card.name}</DialogDescription>}
          </DialogHeader>
          {correctingCard && activeGames.length > 1 && (
            <NativeSelect
              aria-label={t("scanPile.game")}
              value={correctionGameKey}
              onChange={(event) => setChosenCorrectionGameKey(event.target.value)}
            >
              {activeGames.map((game) => (
                <option key={game.key} value={game.key}>
                  {game.name}
                </option>
              ))}
            </NativeSelect>
          )}
          {correctingCard && (
            <CardCorrectionSearch
              key={scanPileGroupKey(correctionGameKey, correctingCard.scanId)}
              collectionGuid={undefined}
              gameKey={correctionGameKey}
              defaultLanguage={
                correctionGameKey === correctingCard.gameKey ? correctingCard.lang : defaultCatalogLangOf(correctionGameKey)
              }
              initialQuery={correctionGameKey === correctingCard.gameKey ? correctingCard.card.name : ""}
              onSelect={(chosen) => correctCard(correctingCard, chosen)}
              onCancel={closeCorrection}
            />
          )}
        </DialogContent>
      </Dialog>
      <CreateCollectionDialog
        open={collectionPrefill != null}
        onOpenChange={(open) => {
          if (!open) setCollectionPrefill(null);
        }}
        prefill={collectionPrefill}
        onCreated={(collection) => {
          if (activeOrg && collectionPrefill) {
            rememberScanPileCollection(activeOrg.id, collectionPrefill.gameKey, collectionPrefill.lang, collection.guid);
          }
        }}
      />
    </div>
  );
}
