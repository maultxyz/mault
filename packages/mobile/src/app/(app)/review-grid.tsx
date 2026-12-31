import { LANGUAGE_LABELS } from "@magic-vault/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams, useNavigation } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, Alert, FlatList, ScrollView, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { useAdaptiveColumns } from "@/hooks/use-adaptive-columns";
import { REVIEW_GRID_TABLET_TILE_WIDTH } from "@/lib/constants/layout";
import { PullToRefreshControl } from "@/components/ui/pull-to-refresh-control";
import {
  CARD_LANGUAGES,
  cardFoilTypeOptions,
  checkLanguagePrintingAvailability,
  cardStampOptionsFor,
  cardStampLabelKeys,
  isCardLanguage,
  collectAllReviewCards,
  reviewGridAttributesOf,
  reviewGridAttributeUpdate,
  type ReviewGridAttributes,
  type ReviewGridAttributeUpdate,
  type ReviewGridCard,
} from "@magic-vault/shared";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { TabStrip } from "@/components/ui/tab-strip";
import {
  acceptReviewCards,
  collectionReviewGridQueryOptions,
  intakeReviewGridQueryOptions,
  loadCollectionReviewCardPage,
  loadIntakeReviewCardPage,
  loadStorageReviewCardPage,
  storageReviewGridQueryOptions,
} from "@/features/cards/api/review-grid";
import { useReviewAutoCheck } from "@/features/cards/api/use-review-auto-check";
import { loadCardLanguagePrintingAvailability } from "@/features/collections/api/collection-cards";
import { useSwipeReviewEnabled } from "@/features/cards/api/use-swipe-review-enabled";
import { ReviewAutoCheckGlow } from "@/features/cards/components/review-auto-check-glow";
import { OtherSideSheet } from "@/features/cards/components/other-side-sheet";
import { ReviewGridTile } from "@/features/cards/components/review-grid-tile";
import { ReviewGridTileSkeleton } from "@/features/cards/components/review-grid-tile-skeleton";
import { ReviewSwipeDeck } from "@/features/cards/components/review-swipe-deck";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";
import { useTheme } from "@/hooks/use-theme";
import { usePanelWidth } from "@/hooks/use-panel-width";
import {
  REVIEW_GRID_SKELETON_SINGLE_COLUMN_TILE_COUNT,
  REVIEW_GRID_WIDE_MIN_WIDTH,
  REVIEW_SWIPE_DECK_MAX_WIDTH,
} from "@/lib/constants/cards";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { PhoneReviewLayout, ReviewGridAttributePicker, ReviewLayout } from "@/lib/interfaces/cards";
import { useConditionGrades } from "@/hooks/use-condition-grades";
import { readPhoneReviewLayout, savePhoneReviewLayout, saveReviewLayout } from "@/lib/review-layout";

export default function ReviewGridScreen() {
  const {
    guid,
    storage: storageGuid,
    intake: intakeGuid,
  } = useLocalSearchParams<{ guid?: string; storage?: string; intake?: string }>();
  const { t } = useTranslation();
  const colors = useTheme();
  const queryClient = useQueryClient();
  const activeOrgId = useActiveOrgId();
  const billing = useQuery(billingQueryOptions(activeOrgId));
  const areYugiohEditionsEnabled = billing.data?.featureFlags?.yugiohEditions === true;
  const areTokenBacksEnabled = billing.data?.featureFlags?.tokenBackChoices === true;
  const isSwipeReviewEnabled = useSwipeReviewEnabled();
  const [phoneLayout, setPhoneLayout] = useState(readPhoneReviewLayout);
  const isSwiping = isSwipeReviewEnabled && phoneLayout === "swipe";
  const navigation = useNavigation();
  useEffect(() => {
    navigation.setOptions({ gestureEnabled: !isSwiping });
  }, [navigation, isSwiping]);
  const width = usePanelWidth();
  const adaptiveColumns = useAdaptiveColumns(width >= REVIEW_GRID_WIDE_MIN_WIDTH ? 2 : 1, REVIEW_GRID_TABLET_TILE_WIDTH);
  const columns = isSwiping ? 1 : adaptiveColumns;
  const collectionReview = useQuery({
    ...collectionReviewGridQueryOptions(guid ?? ""),
    enabled: !storageGuid && !intakeGuid,
  });
  const intakeReview = useQuery({ ...intakeReviewGridQueryOptions(intakeGuid ?? ""), enabled: !!intakeGuid });
  const storageReview = useQuery({ ...storageReviewGridQueryOptions(storageGuid ?? ""), enabled: !!storageGuid });
  const review = intakeGuid ? intakeReview : storageGuid ? storageReview : collectionReview;
  const [hiddenScanIds, setHiddenScanIds] = useState<Set<string>>(new Set());
  const [acceptFailedCount, setAcceptFailedCount] = useState(0);
  const [acceptedCount, setAcceptedCount] = useState(0);
  const [isAcceptingEverything, setIsAcceptingEverything] = useState(false);
  const [attributeDrafts, setAttributeDrafts] = useState<Record<string, ReviewGridAttributes>>({});
  const [attributePicker, setAttributePicker] = useState<ReviewGridAttributePicker | null>(null);
  const conditionGrades = useConditionGrades();
  const [unavailableLanguages, setUnavailableLanguages] = useState<Record<string, string>>({});
  const savedAttributesOf = (card: ReviewGridCard) => reviewGridAttributesOf(card, t("cardDetail.foil"));
  const attributesOf = (card: ReviewGridCard) => attributeDrafts[card.scanId] ?? savedAttributesOf(card);
  const updateSet = (setter: typeof setHiddenScanIds, scanIds: string[], included: boolean) =>
    setter((previous) => {
      const next = new Set(previous);
      for (const scanId of scanIds) {
        if (included) next.add(scanId);
        else next.delete(scanId);
      }
      return next;
    });

  const loadReviewCardPage = intakeGuid
    ? (page: number) => loadIntakeReviewCardPage(intakeGuid, page)
    : storageGuid
      ? (page: number) => loadStorageReviewCardPage(storageGuid, page)
      : guid
        ? (page: number) => loadCollectionReviewCardPage(guid, page)
        : undefined;
  const autoCheck = useReviewAutoCheck({
    cards: review.data?.cards ?? [],
    hiddenScanIds,
    remainingTotal: review.data?.total ?? 0,
    loadReviewCardPage,
    onConfirmed: (scanIds) => {
      updateSet(setHiddenScanIds, scanIds, true);
      setAcceptedCount((previous) => previous + scanIds.length);
    },
    onFinished: () => void review.refetch(),
  });
  const cards = autoCheck.cards;
  const visibleCards = cards.filter((card) => !hiddenScanIds.has(card.scanId));
  const remaining = Math.max(visibleCards.length, (review.data?.total ?? 0) - (cards.length - visibleCards.length));
  const isWaitingForMore = visibleCards.length === 0 && remaining > 0;

  const listRef = useRef<FlatList<ReviewGridCard>>(null);
  const reduceMotion = useReducedMotion();
  const firstCheckingIndex = visibleCards.findIndex((card) => autoCheck.checkingScanIds.has(card.scanId));
  const firstCheckingRow = firstCheckingIndex === -1 ? -1 : Math.floor(firstCheckingIndex / columns);
  useEffect(() => {
    if (firstCheckingRow === -1) return;
    listRef.current?.scrollToIndex({ index: firstCheckingRow, viewPosition: 0.5, animated: !reduceMotion });
  }, [firstCheckingRow, reduceMotion]);

  const accept = async (cardsToAccept: ReviewGridCard[]) => {
    if (cardsToAccept.length === 0) return;
    const scanIds = cardsToAccept.map((card) => card.scanId);
    setAcceptFailedCount(0);
    updateSet(setHiddenScanIds, scanIds, true);
    const attributeUpdates = new Map<string, ReviewGridAttributeUpdate>();
    for (const card of cardsToAccept) {
      const update = reviewGridAttributeUpdate(savedAttributesOf(card), attributeDrafts[card.scanId]);
      if (update) attributeUpdates.set(card.scanId, update);
    }
    const failed = await acceptReviewCards(queryClient, cardsToAccept, attributeUpdates);
    updateSet(
      setHiddenScanIds,
      failed.map((card) => card.scanId),
      false,
    );
    setAcceptFailedCount(failed.length);
    const newlyAcceptedCount = cardsToAccept.length - failed.length;
    setAcceptedCount((previous) => previous + newlyAcceptedCount);
    if (newlyAcceptedCount > 0) {
      AccessibilityInfo.announceForAccessibility(t("reviewGrid.accepted", { count: newlyAcceptedCount }));
    }
  };

  const confirmAcceptAll = () => {
    if (visibleCards.length <= 1) {
      void accept(visibleCards);
      return;
    }
    const cardsToAccept = visibleCards;
    Alert.alert(
      t("reviewGrid.acceptAllConfirmTitle", { count: cardsToAccept.length }),
      t("reviewGrid.acceptAllConfirmDescription"),
      [
        { text: t("common.cancel"), style: "cancel" },
        { text: t("reviewGrid.acceptAll", { count: cardsToAccept.length }), onPress: () => void accept(cardsToAccept) },
      ],
    );
  };

  const canAcceptEverything = !!loadReviewCardPage && remaining > visibleCards.length;

  const acceptEverything = async () => {
    if (!loadReviewCardPage) return;
    setIsAcceptingEverything(true);
    try {
      const everyCard = await collectAllReviewCards(cards, hiddenScanIds, remaining, loadReviewCardPage);
      await accept(everyCard);
    } catch {
      Alert.alert(t("reviewGrid.acceptEverythingFailed"));
    } finally {
      setIsAcceptingEverything(false);
    }
  };

  const confirmAcceptEverything = () => {
    Alert.alert(
      t("reviewGrid.acceptEverythingConfirmTitle", { count: remaining }),
      t("reviewGrid.acceptEverythingConfirmDescription"),
      [
        { text: t("common.cancel"), style: "cancel" },
        { text: t("reviewGrid.acceptEverything", { count: remaining }), onPress: () => void acceptEverything() },
      ],
    );
  };

  const switchPhoneLayout = (layout: PhoneReviewLayout) => {
    savePhoneReviewLayout(layout);
    setPhoneLayout(layout);
  };

  const fixCard = (card: ReviewGridCard) =>
    router.push({
      pathname: "/card/[scanId]",
      params: { scanId: card.scanId, guid: card.collectionGuid, review: "1", fromDeck: "1" },
    });

  const switchLayout = (layout: ReviewLayout) => {
    if (layout === "grid") return;
    const first = visibleCards[0];
    if (!first) return;
    saveReviewLayout("single");
    router.replace({
      pathname: "/card/[scanId]",
      params: {
        scanId: first.scanId,
        guid: first.collectionGuid,
        review: "1",
        ...(intakeGuid ? { intake: intakeGuid } : storageGuid ? { storage: storageGuid } : {}),
      },
    });
  };

  const pickerAttributes = attributePicker ? attributesOf(attributePicker.card) : null;
  const pickerStampLabelKeys = cardStampLabelKeys(attributePicker?.card.card);
  const choosesOtherSide =
    areTokenBacksEnabled && attributePicker?.field === "stamp" && !!attributePicker.card.card?.tokenBacks?.length;
  const pickerOptions =
    attributePicker && pickerAttributes
      ? {
          foilType: [
            { value: "", label: t("cardDetail.foilNone") },
            ...cardFoilTypeOptions([t("cardDetail.foil")], attributePicker.card.card, pickerAttributes.foilType).map(
              (option) => ({ value: option, label: option }),
            ),
          ],
          stamp: [
            {
              value: "",
              label: t(`cardDetail.${pickerStampLabelKeys.none}`),
            },
            ...cardStampOptionsFor(
              attributePicker.card.card,
              pickerAttributes.stamp,
              areYugiohEditionsEnabled,
              areTokenBacksEnabled,
            ).map((option) => ({ value: option, label: option })),
          ],
          condition: conditionGrades.choices.map((choice) => ({ value: choice.value, label: choice.label })),
          language: (isCardLanguage(pickerAttributes.language)
            ? [...CARD_LANGUAGES]
            : [pickerAttributes.language, ...CARD_LANGUAGES]
          ).map((option) => ({ value: option, label: LANGUAGE_LABELS[option] ?? option })),
        }[attributePicker.field]
      : [];
  const pickerTitles = {
    foilType: t("cardDetail.foil"),
    stamp: t(`cardDetail.${pickerStampLabelKeys.label}`),
    condition: t("cardDetail.condition"),
    language: t("cardDetail.language"),
  };
  const chooseLanguage = async (card: ReviewGridCard, language: string) => {
    const isAvailable = await checkLanguagePrintingAvailability(() =>
      loadCardLanguagePrintingAvailability(card.collectionGuid, card.scanId, language),
    );
    setUnavailableLanguages((previous) => {
      const next = { ...previous };
      if (isAvailable) delete next[card.scanId];
      else next[card.scanId] = language;
      return next;
    });
    if (!isAvailable) return;
    setAttributeDrafts((previous) => ({
      ...previous,
      [card.scanId]: { ...(previous[card.scanId] ?? savedAttributesOf(card)), language },
    }));
  };
  const languageErrorOf = (card: ReviewGridCard) => {
    const language = unavailableLanguages[card.scanId];
    return language
      ? t("cardDetail.languagePrintingUnavailable", { language: LANGUAGE_LABELS[language] ?? language })
      : null;
  };
  const choosePickerOption = (value: string) => {
    if (!attributePicker || !pickerAttributes) return;
    const { card, field } = attributePicker;
    if (field === "language") {
      setAttributePicker(null);
      void chooseLanguage(card, value);
      return;
    }
    const next: ReviewGridAttributes =
      field === "condition"
        ? { ...pickerAttributes, ...(conditionGrades.fieldsOfGrade(value) ?? {}) }
        : { ...pickerAttributes, [field]: value === "" ? null : value };
    setAttributeDrafts((previous) => ({ ...previous, [card.scanId]: next }));
    setAttributePicker(null);
  };

  const autoCheckButton =
    autoCheck.isAvailable && (autoCheck.status === "running" || autoCheck.status === "pausing") ? (
      <Button
        variant="secondary"
        icon="pause"
        label={t("reviewGrid.autoCheckPause")}
        loading={autoCheck.status === "pausing"}
        disabled={autoCheck.status === "pausing"}
        onPress={autoCheck.pause}
      />
    ) : autoCheck.isAvailable && visibleCards.length > 0 ? (
      <Button
        variant="secondary"
        icon={autoCheck.status === "paused" ? "play" : "sparkles"}
        label={autoCheck.status === "paused" ? t("reviewGrid.autoCheckResume") : t("reviewGrid.autoCheck")}
        accessibilityHint={t("reviewGrid.autoCheckHint")}
        disabled={!autoCheck.canRun}
        onPress={() => void autoCheck.run()}
      />
    ) : null;
  const notices = (
    <>
      {review.isError ? (
        <Callout
          tone="destructive"
          title={t("reviewGrid.loadFailed")}
          action={<Button size="sm" variant="secondary" label={t("recovery.retry")} onPress={() => void review.refetch()} />}
        />
      ) : null}
      {acceptFailedCount > 0 ? (
        <Callout tone="destructive" title={t("reviewGrid.acceptFailed", { count: acceptFailedCount })} />
      ) : null}
    </>
  );

  const tileWidth = (width - SCREEN_GUTTER * 2 - SPACING.md * (columns - 1)) / columns;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader
        title={t("reviewGrid.title")}
        subtitle={
          autoCheck.status === "running" && autoCheck.progress
            ? t("reviewGrid.autoChecking", autoCheck.progress)
            : autoCheck.status === "pausing"
              ? t("reviewGrid.autoCheckPausing")
              : autoCheck.status === "paused" && autoCheck.progress
                ? t("reviewGrid.autoCheckPaused", autoCheck.progress)
                : review.data
                  ? t("reviewGrid.remaining", { count: remaining })
                  : null
        }
        onBack={() => router.back()}
        tabs={
          isSwipeReviewEnabled ? (
            <TabStrip<PhoneReviewLayout>
              items={[
                { value: "swipe", label: t("reviewGrid.layoutSwipe") },
                { value: "grid", label: t("reviewGrid.layoutGrid") },
              ]}
              value={phoneLayout}
              onChange={switchPhoneLayout}
            />
          ) : (
          <TabStrip<ReviewLayout>
            items={[
              { value: "grid", label: t("reviewGrid.layoutGrid") },
              { value: "single", label: t("reviewGrid.layoutOneByOne") },
            ]}
            value="grid"
            onChange={switchLayout}
          />
          )
        }
      />
      <View style={{ flex: 1 }}>
        {isSwiping && visibleCards.length > 0 ? (
          <ScrollView
            contentContainerStyle={{ padding: SCREEN_GUTTER, paddingBottom: SPACING.xxl }}
            refreshControl={<PullToRefreshControl onRefresh={() => review.refetch()} />}
          >
            <View style={{ width: "100%", maxWidth: REVIEW_SWIPE_DECK_MAX_WIDTH, alignSelf: "center", gap: SPACING.lg }}>
              {notices}
              <ReviewSwipeDeck
                cards={visibleCards}
                attributesOf={attributesOf}
                autoCheckOutcomes={autoCheck.outcomes}
                checkingScanIds={autoCheck.checkingScanIds}
                areTokenBacksEnabled={areTokenBacksEnabled}
                onApprove={(card) => void accept([card])}
                onFix={fixCard}
              />
              {autoCheckButton}
            </View>
          </ScrollView>
        ) : (
        <FlatList
          ref={listRef}
          key={columns}
          onScrollToIndexFailed={({ averageItemLength, index }) =>
            listRef.current?.scrollToOffset({ offset: averageItemLength * index, animated: !reduceMotion })
          }
          data={visibleCards}
          keyExtractor={(card) => card.scanId}
          key={columns}
          numColumns={columns}
          columnWrapperStyle={columns > 1 ? { gap: SPACING.md } : undefined}
          contentContainerStyle={{ paddingHorizontal: SCREEN_GUTTER, paddingTop: SCREEN_GUTTER, paddingBottom: SPACING.xxl, gap: SPACING.lg + SPACING.xs }}
          refreshControl={
            <PullToRefreshControl
              onRefresh={() => review.refetch()}
            />
          }
          ListHeaderComponent={
            <View style={{ gap: SPACING.md }}>
              {autoCheckButton}
              {visibleCards.length > 0 ? (
                <Button
                  icon="checkAll"
                  label={t("reviewGrid.acceptAll", { count: visibleCards.length })}
                  onPress={confirmAcceptAll}
                />
              ) : null}
              {canAcceptEverything ? (
                <Button
                  variant="secondary"
                  label={t("reviewGrid.acceptEverything", { count: remaining })}
                  loading={isAcceptingEverything}
                  disabled={isAcceptingEverything}
                  onPress={confirmAcceptEverything}
                />
              ) : null}
              {notices}
            </View>
          }
          ListEmptyComponent={
            review.isPending || isWaitingForMore ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.md }}>
                {Array.from({ length: columns > 1 ? columns : isSwiping ? 1 : REVIEW_GRID_SKELETON_SINGLE_COLUMN_TILE_COUNT }).map((_, index) => (
                  <View key={index} style={{ width: tileWidth }}>
                    <ReviewGridTileSkeleton />
                  </View>
                ))}
              </View>
            ) : review.isError ? undefined : (
              <EmptyState
                icon="success"
                celebrates={acceptedCount > 0}
                title={t("reviewGrid.doneTitle")}
                description={
                  acceptedCount > 0
                    ? t("reviewGrid.doneAccepted", { count: acceptedCount })
                    : t("reviewGrid.doneDescription")
                }
                action={<Button label={t("reviewGrid.done")} onPress={() => router.back()} />}
              />
            )
          }
          renderItem={({ item }) => (
            <View style={{ width: tileWidth }}>
              <ReviewGridTile
                card={item}
                attributes={attributesOf(item)}
                onPickAttribute={(field) => setAttributePicker({ card: item, field })}
                languageError={languageErrorOf(item)}
                onAccept={() => void accept([item])}
                onCorrect={() =>
                  router.push({ pathname: "/card/[scanId]", params: { scanId: item.scanId, guid: item.collectionGuid } })
                }
                autoCheckOutcome={autoCheck.outcomes.get(item.scanId)}
                isAutoChecking={autoCheck.checkingScanIds.has(item.scanId)}
                areEditionsEnabled={areYugiohEditionsEnabled}
                areTokenBacksEnabled={areTokenBacksEnabled}
              />
            </View>
          )}
        />
        )}
        <ReviewAutoCheckGlow isActive={autoCheck.status === "running" || autoCheck.status === "pausing"} />
      </View>
      <OtherSideSheet
        visible={choosesOtherSide}
        sides={attributePicker?.card.card?.tokenBacks ?? []}
        selectedSide={pickerAttributes?.stamp ?? null}
        onChange={(side) => choosePickerOption(side ?? "")}
        onClose={() => setAttributePicker(null)}
      />
      <OptionSheet
        visible={!!attributePicker && !choosesOtherSide}
        title={attributePicker ? pickerTitles[attributePicker.field] : ""}
        options={pickerOptions}
        selected={
          attributePicker && pickerAttributes
            ? [
                attributePicker.field === "condition"
                  ? conditionGrades.gradeOf(pickerAttributes)
                  : (pickerAttributes[attributePicker.field] ?? ""),
              ]
            : []
        }
        onSelect={choosePickerOption}
        onClose={() => setAttributePicker(null)}
      />
    </View>
  );
}
