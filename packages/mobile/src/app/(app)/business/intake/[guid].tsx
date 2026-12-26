import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { bulkJobLabel, bulkJobPercent, buylistOfferFor, type BulkJobQueued, type IntakeLotCard } from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Pill } from "@/components/ui/pill";
import { Screen } from "@/components/ui/screen";
import { SectionHeader } from "@/components/ui/section-header";
import { SectionSkeleton } from "@/components/ui/section-skeleton";
import {
  buyPerformanceQueryOptions,
  cancelIntakeLot,
  deleteIntakeLot,
  intakeLotCardsQueryOptions,
  intakeLotQueryOptions,
} from "@/features/business/api/business";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { BusinessDetailSkeleton } from "@/features/business/components/business-detail-skeleton";
import { BusinessTipsButton } from "@/features/business/components/business-tips-button";
import { BusinessTipsSheet } from "@/features/business/components/business-tips-sheet";
import { useBusinessTips } from "@/features/business/lib/use-business-tips";
import { useMobileSellingToolsEnabled } from "@/features/business/api/use-mobile-selling-tools-enabled";
import { useMobileShopToolsEnabled } from "@/features/business/api/use-mobile-shop-tools-enabled";
import { PRICE_LABELS_PATHNAME } from "@/lib/constants/price-labels";
import { useStartIntakeReview } from "@/features/business/api/use-start-intake-review";
import { useMobileCatchUpEnabled } from "@/features/org/api/use-mobile-catch-up-enabled";
import { useBusinessAction } from "@/features/business/api/use-business-action";
import { useIntakeCardEdits } from "@/features/business/api/use-intake-card-edits";
import { IntakeLotCardRow } from "@/features/business/components/intake-lot-card-row";
import { IntakeOfferSummary } from "@/features/business/components/intake-offer-summary";
import { BuyPerformanceSection } from "@/features/business/components/buy-performance-section";
import { BulkJobSection } from "@/features/bulk-jobs/components/bulk-job-section";
import { useScanTarget } from "@/features/collections/api/use-scan-target";
import { useActiveOrgId } from "@/hooks/use-org";
import { ApiResultError } from "@/lib/api/api-result-error";
import { BUSINESS_STATUS_TONES, BUY_SOURCE_ICONS, INTAKE_STATUS_ICONS } from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import type { IntakeLotCardAmountMode } from "@/lib/interfaces/business";

export default function IntakeLotScreen() {
  const { guid } = useLocalSearchParams<{ guid: string }>();
  const { t, i18n } = useTranslation();
  const orgId = useActiveOrgId();
  const { run: runAction, refresh } = useBusinessAction();
  const { setScanTargetGuid } = useScanTarget();
  const edits = useIntakeCardEdits(guid);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingScanId, setEditingScanId] = useState<string | null>(null);
  const [selectedScanIds, setSelectedScanIds] = useState<Set<string> | null>(null);
  const lotQuery = useQuery(intakeLotQueryOptions(guid));
  const lot = lotQuery.data;
  const isOpen = lot?.status === "open";
  const bulkJob = lot?.bulkJob;
  const isAcceptingNow = bulkJob !== undefined && bulkJob.kind !== "intakeTransfer";
  const canChangeLot = isOpen && !isAcceptingNow;
  const [wasAccepting, setWasAccepting] = useState(isAcceptingNow);
  const [hasFinishedInBackground, setHasFinishedInBackground] = useState(false);
  if (lot && isAcceptingNow !== wasAccepting) {
    setWasAccepting(isAcceptingNow);
    if (wasAccepting && lot.status === "accepted") setHasFinishedInBackground(true);
  }
  const isOpenedProduct = lot?.sourceType === "opened";
  const cards = useInfiniteQuery(intakeLotCardsQueryOptions(guid));
  const access = useQuery(businessAccessQueryOptions(orgId));
  const isMobileShopToolsEnabled = useMobileShopToolsEnabled();
  const isSellingToolsEnabled = useMobileSellingToolsEnabled();
  const isCatchUpEnabled = useMobileCatchUpEnabled();
  const startReview = useStartIntakeReview(guid);
  const tips = useBusinessTips("buys", !!access.data && !access.data.isLocked);
  const canAccept = !!access.data?.canAcceptIntake;
  const showMoney = !!access.data?.canViewCosts;
  const cardItems = cards.data?.pages.flatMap((page) => page.items) ?? [];
  const canTransfer =
    lot?.status === "accepted" &&
    !bulkJob &&
    lot.ownsCollection &&
    !lot.collectionDeleted &&
    lot.cardsInSource > 0 &&
    canAccept;
  const performance = useQuery(buyPerformanceQueryOptions(guid, showMoney && lot?.status === "accepted"));
  const canEditCards = canChangeLot && !lot?.collectionDeleted;
  const isSelecting = selectedScanIds !== null && canEditCards;
  const amountMode: IntakeLotCardAmountMode = !showMoney
    ? "none"
    : isOpen
      ? isOpenedProduct
        ? "none"
        : canEditCards
          ? "editOffer"
          : "showOffer"
      : "showCost";

  const cancelledMessage = (result: BulkJobQueued | null) =>
    result?.queuedJob ? t("bulkJobs.started") : t("business.intake.cancelled");

  const confirmCancel = () => {
    if (!lot) return;
    Alert.alert(t("business.intake.cancelTitle"), t("business.intake.cancelDescription", { name: lot.customerName }), [
      { text: t("business.back"), style: "cancel" },
      {
        text: t("business.intake.cancelKeepCards"),
        onPress: () => void runAction(() => cancelIntakeLot(lot.guid, { removeCards: false }), cancelledMessage),
      },
      {
        text: t("business.intake.cancelRemoveCards", { count: lot.cardCount }),
        style: "destructive",
        onPress: () => void runAction(() => cancelIntakeLot(lot.guid, { removeCards: true }), cancelledMessage),
      },
    ]);
  };

  const confirmDelete = () => {
    if (!lot) return;
    Alert.alert(t("business.intake.deleteTitle"), t("business.intake.deleteDescription"), [
      { text: t("business.back"), style: "cancel" },
      {
        text: t("business.delete"),
        style: "destructive",
        onPress: () => void runAction(() => deleteIntakeLot(lot.guid), t("business.intake.deleted"), () => router.back()),
      },
    ]);
  };

  const scanIntoLot = () => {
    if (!lot) return;
    setScanTargetGuid(lot.collectionGuid);
    router.navigate("/scan");
  };

  const removeCards = (removed: IntakeLotCard[]) => {
    if (!lot) return;
    setEditingScanId(null);
    edits.removeCards(lot.collectionGuid, removed);
  };

  const toggleSelected = (scanId: string) =>
    setSelectedScanIds((previous) => {
      const next = new Set(previous);
      if (next.has(scanId)) next.delete(scanId);
      else next.add(scanId);
      return next;
    });

  const menuOptions = [
    ...(isCatchUpEnabled && lot && lot.cardCount > 0 && !lot.collectionDeleted
      ? [{ value: "review", label: t("business.intake.review.start") }]
      : []),
    ...(canEditCards ? [{ value: "addCard", label: t("business.intake.addCard") }] : []),
    ...(canEditCards && cardItems.length > 0 && !isSelecting
      ? [{ value: "select", label: t("business.intake.selectCards") }]
      : []),
    ...(canChangeLot && canAccept ? [{ value: "cancel", label: t("business.intake.cancelLot") }] : []),
    ...(!isOpen && canAccept ? [{ value: "delete", label: t("business.delete") }] : []),
    ...(lot && isMobileShopToolsEnabled && access.data && !access.data.isLocked
      ? [{ value: "priceLabels", label: t("business.priceLabels.printForLot") }]
      : []),
    ...(lot && isSellingToolsEnabled && lot.cardCount > 0
      ? [{ value: "receipt", label: t("business.receipt.open") }]
      : []),
    ...(lot && !lot.collectionDeleted ? [{ value: "collection", label: t("business.intake.openCollection") }] : []),
  ];
  const chooseMenuAction = (action: string) => {
    setMenuOpen(false);
    if (action === "review") void startReview();
    if (action === "receipt" && lot) {
      router.push({ pathname: "/business/intake-receipt", params: { guid: lot.guid } });
    }
    if (action === "addCard" && lot) {
      router.push({ pathname: "/add-card", params: { addToCollection: lot.collectionGuid } });
    }
    if (action === "select") {
      setEditingScanId(null);
      setSelectedScanIds(new Set());
    }
    if (action === "cancel") confirmCancel();
    if (action === "delete") confirmDelete();
    if (action === "priceLabels" && lot) {
      router.push({ pathname: PRICE_LABELS_PATHNAME, params: { source: "lot", guid: lot.guid } });
    }
    if (action === "collection" && lot) router.push({ pathname: "/collection/[guid]", params: { guid: lot.collectionGuid } });
  };

  const selectedCards = isSelecting ? cardItems.filter((card) => !!selectedScanIds?.has(card.scanId)) : [];
  const footer = !lot ? null : isSelecting ? (
    <View style={{ flexDirection: "row", gap: SPACING.sm }}>
      <Button
        size="lg"
        variant="secondary"
        style={{ flex: 1 }}
        label={t("common.cancel")}
        onPress={() => setSelectedScanIds(null)}
      />
      <Button
        size="lg"
        variant="destructive"
        icon="trash"
        style={{ flex: 1 }}
        label={t("business.intake.removeSelected", { count: selectedCards.length })}
        disabled={selectedCards.length === 0}
        onPress={() => {
          removeCards(selectedCards);
          setSelectedScanIds(null);
        }}
      />
    </View>
  ) : canEditCards ? (
    canAccept && lot.cardCount > 0 ? (
      <View style={{ flexDirection: "row", gap: SPACING.sm }}>
        <Button size="lg" variant="secondary" icon="scan" label={t("business.intake.scanShort")} onPress={scanIntoLot} />
        <Button
          size="lg"
          icon="check"
          style={{ flex: 1 }}
          label={t("business.buy.finish")}
          onPress={() => router.push({ pathname: "/business/intake-accept", params: { guid: lot.guid } })}
        />
      </View>
    ) : (
      <Button size="lg" icon="scan" label={t("business.intake.scanCards")} onPress={scanIntoLot} />
    )
  ) : canTransfer ? (
    <Button
      size="lg"
      icon="transfer"
      label={t("business.intake.transfer")}
      onPress={() => router.push({ pathname: "/business/intake-transfer", params: { guid: lot.guid } })}
    />
  ) : null;

  return (
    <Screen
      onRefresh={refresh}
      footer={footer}
      header={
        <PageHeader
          title={lot?.customerName ?? t("business.intake.title")}
          subtitle={
            lot
              ? t("business.intake.subtitle", {
                  collection: lot.collectionName,
                  date: new Date(lot.createdAt).toLocaleDateString(i18n.language, { dateStyle: "medium" }),
                })
              : null
          }
          onBack={() => router.back()}
          actions={
            <>
              <BusinessTipsButton onPress={tips.open} />
              {menuOptions.length > 0 ? (
                <IconButton icon="more" accessibilityLabel={t("business.intake.moreActions")} onPress={() => setMenuOpen(true)} />
              ) : null}
            </>
          }
        />
      }
    >
      {lotQuery.isPending ? (
        <BusinessDetailSkeleton pillCount={2} statTileCount={2} hasStatHeading>
          <SectionSkeleton>
            <ListSkeleton rows={3} leading="thumbnail" hasSubtitle />
          </SectionSkeleton>
        </BusinessDetailSkeleton>
      ) : !lot && !(lotQuery.error instanceof ApiResultError) ? (
        <QueryErrorState error={lotQuery.error} onRetry={() => void lotQuery.refetch()} isRetrying={lotQuery.isFetching} />
      ) : !lot ? (
        <EmptyState
          icon="coins"
          title={t("business.intake.notFound")}
          action={<Button variant="secondary" label={t("recovery.retry")} onPress={() => void lotQuery.refetch()} />}
        />
      ) : (
        <>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
            {bulkJob?.hasFailed ? (
              <Pill label={t("bulkJobs.stopped")} tone="destructive" />
            ) : bulkJob ? (
              <Pill
                label={t(`bulkJobs.status.${bulkJobLabel(bulkJob)}`, { percent: bulkJobPercent(bulkJob) })}
                tone="info"
              />
            ) : (
              <Pill
                icon={INTAKE_STATUS_ICONS[lot.status]}
                label={t(`business.status.${lot.status}`)}
                tone={BUSINESS_STATUS_TONES[lot.status]}
              />
            )}
            <Pill icon={BUY_SOURCE_ICONS[lot.sourceType]} label={t(`business.buy.sourceTypes.${lot.sourceType}`)} />
            {lot.payoutMethod ? <Pill label={t(`business.intake.payout.${lot.payoutMethod}`)} /> : null}
          </View>
          {lot.collectionDeleted ? <Callout tone="warning" title={t("business.intake.collectionDeleted")} /> : null}
          <IntakeOfferSummary lot={lot} showsMoney={showMoney} isLive={isOpen} />
          {isOpen && !isOpenedProduct && lot.belowMinimumScanIds.length > 0 ? (
            <Callout
              tone="info"
              title={t("business.intake.belowMinimum", { count: lot.belowMinimumScanIds.length })}
              action={
                isCatchUpEnabled && canEditCards ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    label={t("business.intake.removeSelected", { count: lot.belowMinimumScanIds.length })}
                    onPress={() => edits.removeCardsBelowMinimum(lot.collectionGuid, lot.belowMinimumScanIds)}
                  />
                ) : undefined
              }
            />
          ) : null}
          {bulkJob ? (
            <BulkJobSection job={bulkJob} />
          ) : hasFinishedInBackground && lot.status === "accepted" ? (
            <Callout
              tone="success"
              title={t("business.intake.acceptProgress.finishedTitle")}
              description={t("business.intake.acceptProgress.finished", { count: lot.cardCount })}
            />
          ) : null}
          {performance.data ? <BuyPerformanceSection buyGuid={lot.guid} performance={performance.data} /> : null}
          {performance.isError && !performance.data ? (
            <QueryErrorState
              title={t("business.buy.performance.loadFailed")}
              error={performance.error}
              onRetry={() => void performance.refetch()}
              isRetrying={performance.isFetching}
            />
          ) : null}
          <View style={{ gap: SPACING.sm }}>
            <SectionHeader title={t("business.intake.cardsSection", { count: lot.cardCount })} />
            {isSelecting ? (
              <AppText size="sm" tone="secondary" accessibilityLiveRegion="polite">
                {t("business.intake.selectedCount", { count: selectedCards.length })}
              </AppText>
            ) : null}
            {cards.isError && !cards.data ? (
              <QueryErrorState
                title={t("recovery.cardsLoadFailed")}
                error={cards.error}
                onRetry={() => void cards.refetch()}
                isRetrying={cards.isFetching}
              />
            ) : cards.isPending ? (
              <ListSkeleton rows={3} leading="thumbnail" hasSubtitle />
            ) : cardItems.length === 0 ? (
              <AppText size="sm" tone="secondary">
                {isOpen ? t("business.intake.noCardsOpen") : t("business.intake.noCardsClosed")}
              </AppText>
            ) : (
              <ListGroup>
                {cardItems.map((card) => (
                  <IntakeLotCardRow
                    key={card.scanId}
                    card={card}
                    amountMode={amountMode}
                    showsMarket={showMoney}
                    buylistOffer={buylistOfferFor(card.marketPrice, edits.buylist)}
                    isEditing={editingScanId === card.scanId}
                    checked={isSelecting ? !!selectedScanIds?.has(card.scanId) : undefined}
                    onPress={
                      isSelecting
                        ? () => toggleSelected(card.scanId)
                        : () =>
                            router.push({
                              pathname: "/card/[scanId]",
                              params: { scanId: card.scanId, guid: lot.collectionGuid },
                            })
                    }
                    onStartEdit={() => setEditingScanId(card.scanId)}
                    onCancelEdit={() => setEditingScanId(null)}
                    onSaveOffer={(offer) => {
                      setEditingScanId(null);
                      edits.saveOffer({ card, offer });
                    }}
                    onRemove={canEditCards ? () => removeCards([card]) : undefined}
                  />
                ))}
              </ListGroup>
            )}
            {cards.hasNextPage ? (
              <Button
                variant="secondary"
                label={t("business.showMore")}
                loading={cards.isFetchingNextPage}
                onPress={() => void cards.fetchNextPage()}
              />
            ) : null}
          </View>
          <ListGroup>
            <ListRow
              icon={BUY_SOURCE_ICONS[lot.sourceType]}
              title={t(`business.buy.nameLabel.${lot.sourceType}`)}
              value={lot.customerName}
            />
            <ListRow
              icon="storage"
              title={t("business.buy.destination")}
              subtitle={
                lot.destinationLocationName
                  ? t("business.buy.destinationWithLocation", {
                      collection: lot.collectionName,
                      location: lot.destinationLocationName,
                    })
                  : lot.collectionName
              }
              subtitleNumberOfLines={2}
            />
          </ListGroup>
          {lot.customerContact || lot.notes ? (
            <ListGroup>
              {lot.customerContact ? <ListRow title={t("business.intake.contact")} value={lot.customerContact} /> : null}
              {lot.notes ? (
                <ListRow title={t("business.intake.notesTitle")} subtitle={lot.notes} subtitleNumberOfLines={6} />
              ) : null}
            </ListGroup>
          ) : null}
        </>
      )}
      <OptionSheet
        visible={menuOpen}
        title={lot?.customerName ?? t("business.intake.title")}
        options={menuOptions}
        selected={[]}
        onSelect={chooseMenuAction}
        onClose={() => setMenuOpen(false)}
      />
      <BusinessTipsSheet topic="buys" visible={tips.isOpen} onClose={tips.close} />
    </Screen>
  );
}
