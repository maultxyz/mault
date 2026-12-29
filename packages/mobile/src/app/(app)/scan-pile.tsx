import { router, useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, FlatList, View } from "react-native";
import {
  correctedScanPileCard,
  defaultCatalogLangOf,
  LANGUAGE_LABELS,
  scanFinishChoices,
  scanPileAlternativeKey,
  scanPileCardWithFinish,
  scanPileGroupKey,
  summarizeScanPileGroups,
  summarizeScanSession,
  swappedScanPileCard,
  type PlayingCard,
  type ScanPileCard,
} from "@magic-vault/shared";
import { CardRow } from "@/components/cards/card-row";
import { AppText } from "@/components/ui/app-text";
import { BottomActionBar } from "@/components/ui/bottom-action-bar";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { ListGroup } from "@/components/ui/list-group";
import { ListGroupItem } from "@/components/ui/list-group-item";
import { ListRow } from "@/components/ui/list-row";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Sheet } from "@/components/ui/sheet";
import { Surface } from "@/components/ui/surface";
import { SwipeRowActions } from "@/components/ui/swipe-row-actions";
import { useToast } from "@/components/ui/toast-provider";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CardCorrectionSearch } from "@/features/cards/components/card-correction-search";
import { ExportSheet } from "@/features/cards/components/export-sheet";
import { gamesQueryOptions } from "@/features/games/api/games";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useScanPile } from "@/features/scanner/api/use-scan-pile";
import { useScanPileExport } from "@/features/scanner/api/use-scan-pile-export";
import { useScanPileFiling } from "@/features/scanner/api/use-scan-pile-filing";
import { openCatalogCard } from "@/features/search/lib/open-catalog-card";
import { usePricing } from "@/hooks/use-pricing";
import { useSession } from "@/lib/auth/session";
import { useTheme } from "@/hooks/use-theme";
import { NO_STORAGE_LOCATION_OPTION_VALUE, SCAN_PILE_DELETE_COUNTDOWN_SECONDS } from "@/lib/constants/scan-pile";
import { NOT_FOIL_OPTION_VALUE } from "@/lib/constants/scanner";
import { BATCH_SCAN_CORRECTION_SHEET_MAX_HEIGHT_RATIO } from "@/lib/constants/scanner";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import { absoluteUrl } from "@/lib/url";
import { privateTitleIcon } from "@/lib/private-title-icon";

export default function ScanPileScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const focused = useIsFocused();
  const { showToast } = useToast();
  const pricing = usePricing();
  const pile = useScanPile();
  const queryClient = useQueryClient();
  const filing = useScanPileFiling(pile);
  const pileExport = useScanPileExport(pile.cards);
  const { data: games = [] } = useQuery(gamesQueryOptions);
  const activeGames = games.filter((game) => game.isActive);
  const { activeOrgId } = useSession();
  const { data: billing } = useQuery(billingQueryOptions(activeOrgId));
  const hasSwipeActions = billing?.featureFlags?.scanPileSwipeActions === true;
  const hasFinishChoice = billing?.featureFlags?.scanPileFinish === true;
  const [choosingFinishScanId, setChoosingFinishScanId] = useState<string | null>(null);
  const [choosingGroupKey, setChoosingGroupKey] = useState<string | null>(null);
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const [selectedScanId, setSelectedScanId] = useState<string | null>(null);
  const choosingGroup = filing.groups.find((group) => scanPileGroupKey(group.gameKey, group.lang) === choosingGroupKey) ?? null;
  const [correctingScanId, setCorrectingScanId] = useState<string | null>(null);
  const [chosenCorrectionGameKey, setChosenCorrectionGameKey] = useState<string | null>(null);
  const [correctionGamePickerOpen, setCorrectionGamePickerOpen] = useState(false);
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);
  const [deleteCountdown, setDeleteCountdown] = useState(SCAN_PILE_DELETE_COUNTDOWN_SECONDS);

  useEffect(() => {
    if (!deleteDialogVisible) return;
    setDeleteCountdown(SCAN_PILE_DELETE_COUNTDOWN_SECONDS);
    const interval = setInterval(() => {
      setDeleteCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [deleteDialogVisible]);
  const selectedCard = pile.cards.find((card) => card.scanId === selectedScanId) ?? null;
  const correctingCard = pile.cards.find((card) => card.scanId === correctingScanId) ?? null;
  const correctionGameKey = chosenCorrectionGameKey ?? correctingCard?.gameKey ?? "";
  const closeCorrection = () => {
    setCorrectingScanId(null);
    setChosenCorrectionGameKey(null);
    setCorrectionGamePickerOpen(false);
  };
  const gameName = (gameKey: string) => games.find((game) => game.key === gameKey)?.name ?? gameKey;
  const finishChoicesOf = (card: ScanPileCard | null) =>
    hasFinishChoice && card
      ? scanFinishChoices(card.card, games.find((game) => game.key === card.gameKey)?.foilTypes ?? [], card.foilType)
      : null;
  const finishLabel = (card: ScanPileCard) => card.foilType ?? t("scanPile.nonFoil");
  const choosingFinishCard = pile.cards.find((card) => card.scanId === choosingFinishScanId) ?? null;
  const choosingFinishChoices = finishChoicesOf(choosingFinishCard);
  const selectedCardFinishChoices = finishChoicesOf(selectedCard);
  const languageName = (lang: string) => LANGUAGE_LABELS[lang] ?? lang;
  const priceOfCard = (card: ScanPileCard) =>
    pricing.priceOf(card.card, { isFoil: !!card.isFoil, foilType: card.foilType, stamp: card.stamp }, card.condition);
  const summary = useMemo(
    () =>
      summarizeScanSession(
        pile.cards.map((card) => ({ card, isMatched: true, saveState: "inPile" as const })),
        ({ card }) => pricing.priceOf(card.card, { isFoil: !!card.isFoil, foilType: card.foilType, stamp: card.stamp }, card.condition),
      ),
    [pile.cards, pricing],
  );
  const storageLocationName =
    filing.storageLocations.find((location) => location.guid === filing.storageLocationGuid)?.name ??
    t("scan.destination.noLocation");
  const pileMix = summarizeScanPileGroups(filing.groups);

  const removeCard = (card: ScanPileCard) => {
    const removed = pile.remove([card.scanId]);
    setSelectedScanId(null);
    showToast({
      message: t("scanPile.removed", { name: card.card.name }),
      action: { label: t("scanPile.undo"), onPress: () => pile.restore(removed) },
    });
  };

  const handleDeletePile = () => {
    pile.clear();
    setDeleteDialogVisible(false);
    showToast({ message: t("scanPile.deleted"), tone: "success" });
  };

  const correctCard = (card: ScanPileCard, chosen: PlayingCard) => {
    closeCorrection();
    pile.replace(card.scanId, correctedScanPileCard(card, chosen, correctionGameKey));
    showToast({ message: t("scan.panel.swapped", { name: chosen.name }), tone: "success" });
  };

  const swapCard = (card: ScanPileCard, alternativeKey: string) => {
    const swapped = swappedScanPileCard(card, alternativeKey);
    setSelectedScanId(null);
    if (!swapped?.card) return;
    pile.replace(card.scanId, swapped);
    showToast({ message: t("scan.panel.swapped", { name: swapped.card.name }), tone: "success" });
  };

  const filePile = async () => {
    const result = await filing.file();
    if (result.stopReason) {
      Alert.alert(
        t("scanPile.filedPartialTitle", { count: result.filedScanIds.length }),
        t(`scanPile.stopReasons.${result.stopReason}`),
      );
      return;
    }
    router.back();
    showToast({ message: t("scanPile.filed", { count: result.filedScanIds.length }), tone: "success" });
  };

  const filingSection = (
    <View style={{ gap: SPACING.md, paddingHorizontal: SCREEN_GUTTER, paddingBottom: SPACING.lg }}>
      {pileMix.mix ? (
        <Callout
          tone="info"
          title={t(`scanPile.mixedPile.${pileMix.mix}`, { gameCount: pileMix.gameCount, languageCount: pileMix.languageCount })}
          description={t("scanPile.severalGroupsDescription")}
        />
      ) : null}
      <Surface padded={false} style={{ paddingVertical: SPACING.xs }}>
        {filing.groups.map((group) => {
          const key = scanPileGroupKey(group.gameKey, group.lang);
          const collectionName = group.collections.find(
            (collection) => collection.guid === group.collectionGuid,
          )?.name;
          return (
            <ListRow
              key={key}
              icon="collections"
              title={t("scanPile.groupTitle", {
                game: gameName(group.gameKey),
                language: languageName(group.lang),
                count: group.cards.length,
              })}
              value={collectionName ?? t("scanPile.chooseCollection")}
              tone={collectionName ? "default" : "destructive"}
              disabled={filing.progress != null}
              onPress={() => setChoosingGroupKey(key)}
            />
          );
        })}
        {filing.canStore ? (
          <ListRow
            icon="storage"
            title={t("scan.destination.title")}
            value={storageLocationName}
            disabled={filing.progress != null}
            onPress={() => setLocationPickerOpen(true)}
          />
        ) : null}
      </Surface>
      {filing.progress ? (
        <View style={{ gap: SPACING.xs }}>
          <AppText size="sm" tone="secondary" accessibilityLiveRegion="polite">
            {t("scanPile.filingProgress", { filed: filing.progress.filed, total: filing.progress.total })}
          </AppText>
          <ProgressBar
            fraction={filing.progress.total > 0 ? filing.progress.filed / filing.progress.total : 0}
            accessibilityValue={{ min: 0, max: filing.progress.total, now: filing.progress.filed }}
          />
        </View>
      ) : null}
      <AppText size="sm" weight="semibold" accessibilityRole="header">
        {t("scanPile.cardsHeading", { count: pile.cards.length })}
      </AppText>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {focused ? <StatusBar style="auto" /> : null}
      <PageHeader
        title={t("scanPile.title")}
        subtitle={
          summary.value != null
            ? t("scanPile.summaryWithValue", { count: summary.count, value: pricing.format(summary.value) })
            : t("scanPile.summary", { count: summary.count })
        }
        onBack={() => router.back()}
        actions={
          pile.cards.length > 0 || pileExport.isOffered ? (
            <>
              {pileExport.isOffered ? (
                <IconButton
                  icon="upload"
                  accessibilityLabel={t("scanPile.export")}
                  disabled={filing.progress != null}
                  onPress={pileExport.open}
                />
              ) : null}
              {pile.cards.length > 0 ? (
                <IconButton
                  icon="trash"
                  accessibilityLabel={t("scanPile.deletePile")}
                  disabled={filing.progress != null}
                  onPress={() => setDeleteDialogVisible(true)}
                />
              ) : null}
            </>
          ) : undefined
        }
      />
      {pile.cards.length === 0 ? (
        <View style={{ flex: 1, paddingHorizontal: SCREEN_GUTTER }}>
          <EmptyState icon="multiCard" title={t("scanPile.emptyTitle")} description={t("scanPile.emptyDescription")} />
        </View>
      ) : (
        <FlatList
          data={pile.cards}
          keyExtractor={(card) => card.scanId}
          ListHeaderComponent={filingSection}
          contentContainerStyle={{ paddingTop: SCREEN_GUTTER, paddingBottom: SPACING.xl }}
          renderItem={({ item, index }) => {
            const price = priceOfCard(item);
            const cardRow = (
              <View style={{ backgroundColor: colors.card }}>
                <CardRow
                  name={item.card.name}
                  subtitle={[
                    item.card.setName,
                    pileMix.gameCount > 1 ? gameName(item.gameKey) : null,
                    pileMix.languageCount > 1 ? languageName(item.lang) : null,
                    hasFinishChoice ? item.foilType : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                  imageUrl={absoluteUrl(item.card.image?.small ?? item.capturedImageUrl)}
                  isScanPhoto={!item.card.image?.small}
                  price={price != null ? pricing.format(price) : null}
                  lowConfidence={item.lowConfidenceMatch}
                  onPress={filing.progress ? undefined : () => setSelectedScanId(item.scanId)}
                />
              </View>
            );
            return (
              <View style={{ paddingHorizontal: SCREEN_GUTTER }}>
                <ListGroupItem index={index} count={pile.cards.length}>
                  {hasSwipeActions && !filing.progress ? (
                    <SwipeRowActions
                      moreAction={{ label: t("listRow.moreActions"), onPress: () => setSelectedScanId(item.scanId) }}
                      destructiveAction={{ label: t("scanPile.remove"), onPress: () => removeCard(item) }}
                    >
                      {cardRow}
                    </SwipeRowActions>
                  ) : (
                    cardRow
                  )}
                </ListGroupItem>
              </View>
            );
          }}
        />
      )}
      {pile.cards.length > 0 ? (
        <BottomActionBar>
          <Button
            size="lg"
            icon="collections"
            label={t("scanPile.file", { count: filing.readyCardCount || pile.cards.length })}
            loading={filing.progress != null}
            disabled={!filing.canFile}
            onPress={() => void filePile()}
          />
        </BottomActionBar>
      ) : null}
      <ExportSheet {...pileExport.sheet} title={t("scanPile.export")} />
      <OptionSheet
        visible={!!choosingGroup}
        title={t("scanPile.chooseCollection")}
        description={
          choosingGroup
            ? t("scanPile.groupTitle", {
                game: gameName(choosingGroup.gameKey),
                language: languageName(choosingGroup.lang),
                count: choosingGroup.cards.length,
              })
            : undefined
        }
        options={(choosingGroup?.collections ?? []).map((collection) => ({
          value: collection.guid,
          label: collection.name,
          badge: collection.matchAllLanguages ? t("scanPile.allLanguagesBadge") : undefined,
        }))}
        selected={choosingGroup?.collectionGuid ? [choosingGroup.collectionGuid] : []}
        emptyMessage={t("scanPile.noMatchingCollections")}
        onSelect={(collectionGuid) => {
          if (choosingGroup) filing.setCollectionGuid(choosingGroup.gameKey, choosingGroup.lang, collectionGuid);
          setChoosingGroupKey(null);
        }}
        onClose={() => setChoosingGroupKey(null)}
        footer={
          choosingGroup ? (
            <Button
              variant="secondary"
              icon="plus"
              label={t("scanPile.newCollection")}
              onPress={() => {
                const { gameKey, lang } = choosingGroup;
                setChoosingGroupKey(null);
                router.push({ pathname: "/collection-new", params: { gameKey, lang } });
              }}
            />
          ) : undefined
        }
      />
      <OptionSheet
        visible={locationPickerOpen}
        title={t("scan.destination.title")}
        options={[
          { value: NO_STORAGE_LOCATION_OPTION_VALUE, label: t("scan.destination.noLocation") },
          ...filing.storageLocations.map((location) => ({ value: location.guid, label: location.name, titleIcon: privateTitleIcon(location, t) })),
        ]}
        selected={[filing.storageLocationGuid ?? NO_STORAGE_LOCATION_OPTION_VALUE]}
        onSelect={(value) => {
          filing.setStorageLocationGuid(value === NO_STORAGE_LOCATION_OPTION_VALUE ? null : value);
          setLocationPickerOpen(false);
        }}
        onClose={() => setLocationPickerOpen(false)}
      />
      <OptionSheet
        visible={!!selectedCard}
        title={selectedCard?.card.name ?? ""}
        description={selectedCard?.alternativeMatches?.length ? t("scanPile.swapDescription") : undefined}
        options={(selectedCard?.alternativeMatches ?? []).map((alternative) => ({
          value: scanPileAlternativeKey(alternative),
          label: alternative.name,
          description: [alternative.setName, alternative.lang ? languageName(alternative.lang) : null]
            .filter(Boolean)
            .join(" · "),
        }))}
        selected={[]}
        emptyMessage={t("scanPile.noAlternatives")}
        onSelect={(value) => {
          if (selectedCard) swapCard(selectedCard, value);
        }}
        onClose={() => setSelectedScanId(null)}
        footer={
          selectedCard ? (
            <View style={{ gap: SPACING.sm }}>
              {selectedCardFinishChoices ? (
                <Button
                  variant="secondary"
                  icon="sparkles"
                  label={t("scanPile.finishButton", { finish: finishLabel(selectedCard) })}
                  onPress={() => {
                    setSelectedScanId(null);
                    setChoosingFinishScanId(selectedCard.scanId);
                  }}
                />
              ) : null}
              <Button
                variant="secondary"
                icon="search"
                label={t("scanPile.searchForCard")}
                onPress={() => {
                  setSelectedScanId(null);
                  setCorrectingScanId(selectedCard.scanId);
                }}
              />
              <Button
                variant="secondary"
                icon="info"
                label={t("scanPile.cardDetails")}
                onPress={() => {
                  setSelectedScanId(null);
                  openCatalogCard(queryClient, selectedCard.gameKey, selectedCard.card);
                }}
              />
              <Button
                variant="destructive"
                icon="trash"
                label={t("scanPile.remove")}
                onPress={() => removeCard(selectedCard)}
              />
            </View>
          ) : undefined
        }
      />
      <OptionSheet
        visible={!!choosingFinishChoices}
        title={t("scanPile.finish")}
        description={choosingFinishCard?.card.name}
        options={[
          ...(choosingFinishChoices?.allowsNonFoil ? [{ value: NOT_FOIL_OPTION_VALUE, label: t("scanPile.nonFoil") }] : []),
          ...(choosingFinishChoices?.foilTypes ?? []).map((foilType) => ({ value: foilType, label: foilType })),
        ]}
        selected={[choosingFinishCard?.foilType ?? NOT_FOIL_OPTION_VALUE]}
        onSelect={(value) => {
          if (choosingFinishCard) {
            pile.replace(choosingFinishCard.scanId, scanPileCardWithFinish(value === NOT_FOIL_OPTION_VALUE ? null : value));
          }
          setChoosingFinishScanId(null);
        }}
        onClose={() => setChoosingFinishScanId(null)}
      />
      <Sheet
        visible={!!correctingCard}
        onClose={closeCorrection}
        title={t("scanPile.searchForCard")}
        description={correctingCard?.card.name ?? null}
        maxHeightRatio={BATCH_SCAN_CORRECTION_SHEET_MAX_HEIGHT_RATIO}
      >
        {correctingCard ? (
          <View style={{ gap: SPACING.md }}>
            {activeGames.length > 1 ? (
              <ListGroup>
                <ListRow
                  icon="collections"
                  title={t("scanPile.game")}
                  value={gameName(correctionGameKey)}
                  onPress={() => setCorrectionGamePickerOpen(true)}
                />
              </ListGroup>
            ) : null}
            <CardCorrectionSearch
              key={scanPileGroupKey(correctionGameKey, correctingCard.scanId)}
              scope={{ gameKey: correctionGameKey }}
              defaultLanguage={
                correctionGameKey === correctingCard.gameKey ? correctingCard.lang : defaultCatalogLangOf(correctionGameKey)
              }
              initialQuery={correctionGameKey === correctingCard.gameKey ? correctingCard.card.name : ""}
              onSelect={(chosen) => correctCard(correctingCard, chosen)}
            />
            <OptionSheet
              visible={correctionGamePickerOpen}
              title={t("scanPile.game")}
              options={activeGames.map((game) => ({ value: game.key, label: game.name }))}
              selected={[correctionGameKey]}
              onSelect={(gameKey) => {
                setCorrectionGamePickerOpen(false);
                setChosenCorrectionGameKey(gameKey);
              }}
              onClose={() => setCorrectionGamePickerOpen(false)}
            />
          </View>
        ) : null}
      </Sheet>
      <Sheet
        visible={deleteDialogVisible}
        onClose={() => setDeleteDialogVisible(false)}
        title={t("scanPile.deletePileConfirmTitle")}
        description={t("scanPile.deletePileConfirmDescription", { count: pile.cards.length })}
      >
        <View style={{ gap: SPACING.sm }}>
          <Button
            variant="destructive"
            icon="trash"
            label={
              deleteCountdown === 0
                ? t("scanPile.deletePileDeleteReady")
                : t("scanPile.deletePileDelete", { countdown: deleteCountdown })
            }
            disabled={deleteCountdown > 0}
            onPress={handleDeletePile}
          />
          <Button variant="secondary" label={t("scanPile.deletePileCancel")} onPress={() => setDeleteDialogVisible(false)} />
        </View>
      </Sheet>
    </View>
  );
}
