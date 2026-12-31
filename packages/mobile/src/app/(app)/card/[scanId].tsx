import {
  CARD_ACTIVITY_QUERY_KEY,
  formatStorageSlot,
  LANGUAGE_LABELS,
  needsCardCorrectionConfirmation,
  rarityLabel,
  scanRouteReasonMessage,
} from "@magic-vault/shared";
import { CardNeighbourButtons } from "@/features/cards/components/card-neighbour-buttons";
import { CardSwipeNavigation } from "@/features/cards/components/card-swipe-navigation";
import { cardNeighboursOf } from "@/features/cards/lib/card-neighbours-store";
import type { CardNeighbourReference } from "@/lib/interfaces/cards";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useMutationState, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams, useNavigation, usePreventRemove } from "expo-router";
import { useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, Alert, Linking, Pressable, View } from "react-native";
import {
  CARD_LANGUAGES,
  READY_TO_LIST_CARD_TAG,
  cardTagNameKey,
  cardMarketplaceListings,
  marketplaceSellerListingUrl,
  cardTagsSetOn,
  cardFoilTypeOptions,
  unresolvedFinishOptions,
  cardStampLabelKeys,
  cardStampOptionsFor,
  needsTokenBackChoice,
  tokenBackReviewPatch,
  DEFAULT_CARD_CONDITION,
  isCardLanguage,
  scanLanguage,
  type CardCondition,
  conditionRequestFields,
  type CardTag,
  type CatalogGame,
  type PlayingCard,
  type ScanImageSide,
  scanDraftFormSchema,
  type ScanDraftFormValues,
} from "@magic-vault/shared";
import { ScanPhoto } from "@/components/cards/scan-photo";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { CollapsibleSection } from "@/components/ui/collapsible-section";
import { DecimalTextField } from "@/components/ui/decimal-text-field";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { CardSortTestRow } from "@/features/rules/components/card-sort-test-row";
import { useMobileSorterToolsEnabled } from "@/features/sorter/api/use-mobile-sorter-tools-enabled";
import { useAvailableCardTags, useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { Pill } from "@/components/ui/pill";
import { SectionHeader } from "@/components/ui/section-header";
import { Surface } from "@/components/ui/surface";
import { Skeleton } from "@/components/ui/skeleton";
import { useCardCorrection } from "@/features/cards/api/use-card-correction";
import { useCardDeletion } from "@/features/cards/api/use-card-deletion";
import {
  patchCardsInCaches,
  restoreCardCaches,
  reviewedCardPatch,
  setCardTagsInCaches,
  snapshotCardCaches,
} from "@/features/cards/lib/card-list-cache";
import { useToast } from "@/components/ui/toast-provider";
import { usePrefetchCardDetails } from "@/features/cards/api/use-prefetch-card-details";
import { BinLocationDiagram } from "@/features/cards/components/bin-location-diagram";
import { FinishChoicePrompt } from "@/features/cards/components/finish-choice-prompt";
import { TokenBackPrompt } from "@/features/cards/components/token-back-prompt";
import { OtherSideSheet } from "@/features/cards/components/other-side-sheet";
import { CandidateStrip } from "@/features/cards/components/candidate-strip";
import { CardDetailSkeleton } from "@/features/cards/components/card-detail-skeleton";
import { cardArtSources } from "@/lib/card-art";
import type {
  CardDetailHeaderLocation,
  CardDetailSheet,
  CardDetailStatus,
  CardImageViewerImage,
  CardReviewAccept,
  CardReviewAcceptState,
  CardTagToggle,
  MatchesOpenState,
  ScanDraftSave,
} from "@/lib/interfaces/cards";
import type { CardCachePatchContext } from "@/lib/interfaces/undo";
import { CardCorrectionSearch } from "@/features/cards/components/card-correction-search";
import { CardDetailArt, CardImageFrame } from "@/features/cards/components/card-detail-art";
import { CardImageViewer } from "@/components/cards/card-image-viewer";
import { CardActivityTimeline } from "@/features/cards/components/card-activity-timeline";
import { CardDetailInfoSections } from "@/features/cards/components/card-detail-info-sections";
import { CardAttributeChip } from "@/features/cards/components/card-attribute-chip";
import { CardDetailHeader } from "@/features/cards/components/card-detail-header";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { intakeReviewCardContextQueryOptions, loadIntakeReviewCardPage } from "@/features/cards/api/review-grid";
import { setCardAcquisitionCost } from "@/features/business/api/card-cost";
import { cardPricingQueryOptions } from "@/features/business/api/card-pricing";
import { useOpenBuy } from "@/features/business/api/use-open-buy";
import { CardPricingSection } from "@/features/business/components/card-pricing-section";
import { CardSellPriceSheet } from "@/features/business/components/card-sell-price-sheet";
import {
  cachedCollectionCardPosition,
  cardScanOriginQueryOptions,
  setCollectionCardTags,
  collectionCardQueryOptions,
  invalidateCollectionCards,
  invalidateCollectionCardsAfterEdits,
  scanImageQueryOptions,
  updateCollectionCard,
} from "@/features/collections/api/collection-cards";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { useMoveCardsToCollection } from "@/features/collections/api/use-move-cards-to-collection";
import { usePrivateMoveConfirmation } from "@/features/storage/api/use-private-move-confirmation";
import { useShareCardLink } from "@/features/cards/api/use-share-card-link";
import { useLanguagePrintingCheck } from "@/features/cards/api/use-language-printing-check";
import { useShareScanImage } from "@/features/cards/api/use-share-scan-image";
import { billingQueryOptions } from "@/features/org/api/billing";
import { orgSettingsQueryOptions } from "@/features/org/api/org-settings";
import { confirmCardCorrection } from "@/features/cards/lib/confirm-card-correction";
import {
  cardStorageLocationQueryOptions,
  fetchFirstUnreviewedStorageCard,
  moveCardsToStorageLocation,
  removeCardsFromStorageLocations,
  storageLocationCardContextQueryOptions,
  storageLocationsQueryOptions,
} from "@/features/storage/api/storage";
import { useActiveOrgId } from "@/hooks/use-org";
import { useConditionGrades } from "@/hooks/use-condition-grades";
import { usePricing } from "@/hooks/use-pricing";
import { useScreenReaderEnabled } from "@/hooks/use-screen-reader-enabled";
import { useTheme } from "@/hooks/use-theme";
import {
  CANDIDATE_SECTION_PADDING,
  CANDIDATE_THUMB_SMALL_WIDTH,
  CANDIDATE_THUMB_WIDTH,
  LARGE_CANDIDATE_CARDS_KEY,
  CARD_DETAIL_HEADER_ACTION_COUNT,
  CARD_DETAIL_MENU_SHEETS,
  CARD_DETAIL_REMOVE_ACTION,
  CARD_DETAIL_SHARE_ACTION,
  CARD_REVIEW_ACCEPT_MUTATION_KEY,
} from "@/lib/constants/cards";
import { formatDateTime } from "@/lib/dates";
import { readKv, writeKv } from "@/lib/storage/kv";
import { RADIUS, SPACING, SURFACE_RADIUS } from "@/lib/constants/theme";
import { PAGE_HEADER_ICON_BUTTON_SIZE, TOAST_UNDO_DURATION_MS } from "@/lib/constants/ui";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";
import { CardPrintingsGrid } from "@/features/search/components/card-printings-grid";
import { saveReviewLayout } from "@/lib/review-layout";
import { absoluteUrl } from "@/lib/url";
import { translateFormErrorMessage } from "@/lib/form-validation";
import { errorMessageWithReason } from "@/lib/error-reason";
import { privateTitleIcon } from "@/lib/private-title-icon";

export default function CardDetailScreen() {
  const {
    scanId,
    guid,
    review,
    storage: storageGuid,
    intake: intakeGuid,
    list,
    fromDeck,
  } = useLocalSearchParams<{
    scanId: string;
    guid: string;
    review?: string;
    storage?: string;
    intake?: string;
    list?: string;
    fromDeck?: string;
  }>();
  const reviewMode = review === "1";
  const returnsToReviewDeck = reviewMode && fromDeck === "1";
  const neighbours = list === "1" && !reviewMode ? cardNeighboursOf(scanId) : null;
  const isScreenReaderEnabled = useScreenReaderEnabled();
  const openNeighbour = (neighbour: CardNeighbourReference) =>
    router.replace({
      pathname: "/card/[scanId]",
      params: { scanId: neighbour.scanId, guid: neighbour.collectionGuid, list: "1" },
    });
  const storageReview = reviewMode && !!storageGuid;
  const intakeReview = reviewMode && !storageReview && !!intakeGuid;
  const isScopedReview = storageReview || intakeReview;
  const { t, i18n } = useTranslation();
  const { confirmMoveToLocation, confirmMoveToCollection } = usePrivateMoveConfirmation();
  const colors = useTheme();
  const pricing = usePricing();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const position = useQuery({
    ...collectionCardQueryOptions(guid, scanId, reviewMode && !isScopedReview),
    placeholderData: reviewMode ? undefined : () => cachedCollectionCardPosition(queryClient, guid, scanId),
  });
  const storageContext = useQuery(storageLocationCardContextQueryOptions(storageGuid ?? "", scanId, storageReview));
  const intakeContext = useQuery(intakeReviewCardContextQueryOptions(intakeGuid ?? "", scanId, intakeReview));
  const scopedReviewContext = (intakeReview ? intakeContext.data : storageContext.data) ?? null;
  const image = useQuery(scanImageQueryOptions(guid, scanId));
  const origin = useQuery(cardScanOriginQueryOptions(guid, scanId));
  const hasScanOrigin =
    !!origin.data && (!!origin.data.scannedAt || !!origin.data.scannedBy || !!origin.data.device);
  const storage = useQuery(cardStorageLocationQueryOptions(guid, scanId));
  const activeOrgId = useActiveOrgId();
  const collections = useQuery(collectionsQueryOptions(activeOrgId));
  const businessAccess = useQuery(businessAccessQueryOptions(activeOrgId));
  const hasBusinessTools = !!businessAccess.data && !businessAccess.data.isLocked;
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const availableTags = useAvailableCardTags();
  const canViewCosts = hasBusinessTools && !!businessAccess.data?.canViewCosts;
  const canEditCosts = canViewCosts && !!businessAccess.data?.canEditCosts;
  const canEditSellRule = hasBusinessTools && !!businessAccess.data?.canSetSellPrices;
  const cardPricing = useQuery(cardPricingQueryOptions(activeOrgId, scanId, hasBusinessTools));
  const openBuy = useOpenBuy(hasBusinessTools ? guid : null);
  const isInOpenOpenedProductBuy = !!cardPricing.data?.isInOpenIntake && openBuy?.sourceType === "opened";
  const savedBuyPrice =
    canViewCosts && cardPricing.data
      ? cardPricing.data.isInOpenIntake
        ? cardPricing.data.intakeOffer
        : cardPricing.data.cost
      : null;
  const [isSellPriceSheetOpen, setIsSellPriceSheetOpen] = useState(false);
  const correction = useCardCorrection(guid);
  const [editing, setEditing] = useState(false);
  const [matchesOpenState, setMatchesOpenState] = useState<MatchesOpenState | null>(null);
  const [showsLargeCandidates, setShowsLargeCandidates] = useState(
    () => readKv(LARGE_CANDIDATE_CARDS_KEY) === "true",
  );
  const toggleLargeCandidates = () => {
    const next = !showsLargeCandidates;
    setShowsLargeCandidates(next);
    writeKv(LARGE_CANDIDATE_CARDS_KEY, next ? "true" : null);
  };
  const [sheet, setSheet] = useState<CardDetailSheet | null>(null);
  const billing = useQuery(billingQueryOptions(activeOrgId));
  const orgSettings = useQuery(orgSettingsQueryOptions(activeOrgId));
  const isCardActivityEnabled = billing.data?.featureFlags?.cardActivity === true;
  const areYugiohEditionsEnabled = billing.data?.featureFlags?.yugiohEditions === true;
  const areRouteReasonsEnabled = billing.data?.featureFlags?.routeReasons === true;
  const isCardPrintingsTableEnabled = billing.data?.featureFlags?.cardPrintingsTable === true;
  const canMoveToLocation = !!billing.data && billing.data.storage !== false;
  const locations = useQuery(storageLocationsQueryOptions(activeOrgId, canMoveToLocation));
  const moveTargets = (locations.data ?? []).filter((location) => location.guid !== storage.data?.guid);

  const entry = position.data?.entry.scanId === scanId ? position.data.entry : null;
  const [activityScanId, setActivityScanId] = useState<string | null>(null);
  const canShowActivity = !!entry && !reviewMode && isCardActivityEnabled;
  const isShowingActivity = canShowActivity && activityScanId === scanId;
  const nextScanId = position.data?.nextScanId ?? null;
  const reviewPrefetchStartScanId = !reviewMode
    ? null
    : isScopedReview
      ? scopedReviewContext?.next?.scanId
      : entry
        ? nextScanId
        : null;
  usePrefetchCardDetails(reviewPrefetchStartScanId, {
    collectionGuid: guid,
    reviewMode: reviewMode && !isScopedReview,
    storageGuid: storageReview ? storageGuid : undefined,
    intakeGuid: intakeReview ? intakeGuid : undefined,
  });
  const collection = collections.data?.find((c) => c.guid === guid);
  const gameFoilOptions = collection?.game?.foilTypes?.length ? collection.game.foilTypes : [t("cardDetail.foil")];
  const card = entry?.card;
  const frontCapturedUrl = absoluteUrl(image.data?.capturedImageUrl);
  const capturedBackUrl = absoluteUrl(image.data?.capturedBackImageUrl);
  const [viewerImages, setViewerImages] = useState<CardImageViewerImage[] | null>(null);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [backSideScanId, setBackSideScanId] = useState<string | null>(null);
  const showsCapturedBackSide = !!capturedBackUrl && backSideScanId === scanId;
  const capturedUrl = showsCapturedBackSide ? capturedBackUrl : frontCapturedUrl;
  const showCaptured = image.isPending || !!capturedUrl;
  const shareScanImage = useShareScanImage();
  const downloadCapturedSide = (side: ScanImageSide) =>
    shareScanImage.mutate({ collectionGuid: guid, scanId, side, cardName: card?.name });
  const referenceSources = cardArtSources(card?.image);
  const referenceBackSources = card?.backImage ? cardArtSources(card.backImage) : null;
  const allViewerImages: CardImageViewerImage[] = [
    ...(frontCapturedUrl
      ? [
          {
            title: t("cardDetail.viewerScan"),
            imageUrl: frontCapturedUrl,
            isScanPhoto: true,
            accessibilityLabel: t("cardDetail.capturedScan"),
            onDownload: () => downloadCapturedSide("front"),
          },
        ]
      : []),
    ...(capturedBackUrl
      ? [
          {
            title: t("cardDetail.viewerScanBack"),
            imageUrl: capturedBackUrl,
            isScanPhoto: true,
            accessibilityLabel: t("cardDetail.capturedBackSideAlt"),
            onDownload: () => downloadCapturedSide("back"),
          },
        ]
      : []),
    ...(referenceSources.imageUrl
      ? [
          {
            title: t("cardDetail.viewerCard"),
            imageUrl: referenceSources.imageUrl,
            placeholderUrl: referenceSources.placeholderUrl,
            accessibilityLabel: card?.name ?? t("cardDetail.matchedCard"),
          },
        ]
      : []),
    ...(referenceBackSources?.imageUrl
      ? [
          {
            title: t("cardDetail.viewerCardBack"),
            imageUrl: referenceBackSources.imageUrl,
            placeholderUrl: referenceBackSources.placeholderUrl,
            accessibilityLabel: t("cardDetail.backSideAlt", { name: card?.name ?? "" }),
          },
        ]
      : []),
  ];
  const openImageViewerAt = (imageUrl: string | null | undefined) => {
    if (allViewerImages.length === 0) return;
    setViewerIndex(Math.max(0, allViewerImages.findIndex((image) => image.imageUrl === imageUrl)));
    setViewerImages(allViewerImages);
  };
  const routeReasonMessage =
    areRouteReasonsEnabled && entry?.routeReason && entry.binNumber != null
      ? scanRouteReasonMessage(entry.routeReason, entry.binNumber)
      : null;
  const canConfirm = !!entry && (!!entry.lowConfidenceMatch || !!entry.alternativeMatches?.length) && !entry.corrected;
  const isReviewed = !!entry?.reviewed || !!entry?.corrected;
  const tagsSet = entry ? cardTagsSetOn(entry).filter((tag) => availableTags.includes(tag)) : [];
  const listedOnMarketplaces = cardMarketplaceListings(canListOnMarketplaces ? entry?.marketplaceListings : null);
  const setTagName = (tag: CardTag) => t(`cardTags.names.${entry ? cardTagNameKey(tag, entry) : tag}`);
  const areMatchesOpen = matchesOpenState?.scanId === scanId ? matchesOpenState.isOpen : !isReviewed;

  const candidates = useMemo(() => {
    if (!entry) return [];
    const seen = new Set<string>();
    return [entry.card, ...(entry.alternativeMatches ?? [])].filter((c) => {
      if (seen.has(c.id)) return false;
      seen.add(c.id);
      return true;
    });
  }, [entry]);

  const serverValues = useMemo<ScanDraftFormValues | undefined>(
    () =>
      entry
        ? {
            foilType: entry.foilType ?? (entry.isFoil ? gameFoilOptions[0] : null),
            stamp: entry.stamp ?? null,
            condition: entry.condition ?? DEFAULT_CARD_CONDITION,
            cardmarketCondition: entry.cardmarketCondition ?? null,
            language: scanLanguage(entry),
            acquisitionCost: savedBuyPrice,
          }
        : undefined,
    [entry, gameFoilOptions, savedBuyPrice],
  );
  const form = useForm<ScanDraftFormValues>({
    resolver: zodResolver(scanDraftFormSchema),
    values: serverValues,
    resetOptions: { keepDirtyValues: true },
  });
  const { isDirty, errors } = form.formState;
  const hasSorterTools = useMobileSorterToolsEnabled();
  const draftFoil = form.watch("foilType");
  const draftStamp = form.watch("stamp");
  const draftCondition = form.watch("condition") as CardCondition;
  const draftCardmarketCondition = form.watch("cardmarketCondition");
  const conditionGrades = useConditionGrades();
  const draftConditionGrade = conditionGrades.gradeOf({
    condition: draftCondition,
    cardmarketCondition: draftCardmarketCondition,
  });
  const draftConditionLabel = conditionGrades.labelOfGrade(draftConditionGrade);
  const draftLanguage = form.watch("language");
  const languageOptions: string[] =
    !draftLanguage || isCardLanguage(draftLanguage) ? [...CARD_LANGUAGES] : [draftLanguage, ...CARD_LANGUAGES];
  const { chooseLanguage, unavailableLanguage } = useLanguagePrintingCheck({
    collectionGuid: guid,
    scanId,
    onLanguageAvailable: (language) => form.setValue("language", language, { shouldDirty: true }),
  });
  const languageUnavailableMessage = unavailableLanguage
    ? t("cardDetail.languagePrintingUnavailable", {
        language: LANGUAGE_LABELS[unavailableLanguage] ?? unavailableLanguage,
      })
    : null;
  const price = card
    ? pricing.priceOf(card, { isFoil: draftFoil != null, foilType: draftFoil, stamp: draftStamp }, draftCondition)
    : null;
  const foilOptions = cardFoilTypeOptions(gameFoilOptions, card, draftFoil);
  const printingsGame: CatalogGame | null =
    isCardPrintingsTableEnabled && !reviewMode && entry && card && collection?.game
      ? {
          gameKey: collection.game.key,
          gameName: collection.game.name,
          lang: card.lang ?? collection.lang,
          collectionGuid: collection.guid,
        }
      : null;
  const showsTokenBackPrompts = billing.data?.featureFlags?.tokenBackChoices === true;
  const stampOptions = cardStampOptionsFor(card, draftStamp, areYugiohEditionsEnabled, showsTokenBackPrompts);
  const stampLabelKeys = cardStampLabelKeys(card);
  const choosesOtherSide = showsTokenBackPrompts && !!card?.tokenBacks?.length;
  const stampLabel = t(`cardDetail.${stampLabelKeys.label}`);
  const stampNoneLabel = t(`cardDetail.${stampLabelKeys.none}`);

  const saveDraft = useMutation({
    mutationFn: async ({ values, dirtyFields }: ScanDraftSave) => {
      if (
        dirtyFields.foilType ||
        dirtyFields.stamp ||
        dirtyFields.condition ||
        dirtyFields.cardmarketCondition ||
        dirtyFields.language
      ) {
        await updateCollectionCard(guid, scanId, {
          isFoil: values.foilType != null,
          foilType: values.foilType,
          ...conditionRequestFields({
            condition: values.condition as CardCondition,
            cardmarketCondition: values.cardmarketCondition,
          }),
          ...(dirtyFields.stamp ? { stamp: values.stamp } : {}),
          ...(dirtyFields.language ? { language: values.language } : {}),
        });
      }
      if (dirtyFields.acquisitionCost) {
        await setCardAcquisitionCost(scanId, values.acquisitionCost);
      }
    },
    onMutate: async ({ values, dirtyFields }: ScanDraftSave): Promise<CardCachePatchContext> => {
      const snapshot = await patchCardsInCaches(queryClient, guid, [scanId], {
        ...(dirtyFields.foilType ? { isFoil: values.foilType != null, foilType: values.foilType } : {}),
        ...(dirtyFields.stamp ? { stamp: values.stamp, ...tokenBackReviewPatch(entry?.card, values.stamp) } : {}),
        ...(dirtyFields.condition || dirtyFields.cardmarketCondition
          ? { condition: values.condition as CardCondition, cardmarketCondition: values.cardmarketCondition ?? undefined }
          : {}),
        ...(dirtyFields.language && values.language ? { language: values.language } : {}),
      });
      return { snapshot };
    },
    onSuccess: (_, { values, dirtyFields }) => {
      form.reset(values);
      AccessibilityInfo.announceForAccessibility(t("common.changesSaved"));
      if (entry && (dirtyFields.foilType || dirtyFields.stamp)) {
        void correction.promptAfterScanStateEdit({
          ...entry,
          isFoil: values.foilType != null,
          foilType: values.foilType ?? undefined,
          stamp: values.stamp ?? undefined,
        });
      }
    },
    onError: (_error, _save, context) => {
      if (context) restoreCardCaches(queryClient, context.snapshot);
    },
    onSettled: () => {
      invalidateCollectionCardsAfterEdits(queryClient, guid);
      void queryClient.invalidateQueries({ queryKey: cardPricingQueryOptions(activeOrgId, scanId, hasBusinessTools).queryKey });
    },
  });

  const submitDraft = form.handleSubmit((values) =>
    saveDraft.mutate({ values, dirtyFields: { ...form.formState.dirtyFields } }),
  );
  const finishOptionsToChoose =
    billing.data?.featureFlags?.finishChoicePrompts === true && entry && !isDirty
      ? unresolvedFinishOptions(entry.card, entry)
      : [];
  const chooseFinish = (foilType: string) => {
    if (serverValues) saveDraft.mutate({ values: { ...serverValues, foilType }, dirtyFields: { foilType: true } });
  };
  const discardDraft = () => form.reset(serverValues, DISCARD_RESET_OPTIONS);

  const markCorrect = useMutation({
    mutationFn: (kind: "confirm" | "review") =>
      updateCollectionCard(guid, scanId, kind === "confirm" ? { confirmed: true } : { reviewed: true }),
    onMutate: async (kind): Promise<CardCachePatchContext> => ({
      snapshot: await patchCardsInCaches(queryClient, guid, [scanId], reviewedCardPatch(kind)),
    }),
    onError: (_error, _kind, context) => {
      if (context) restoreCardCaches(queryClient, context.snapshot);
    },
    onSettled: () => invalidateCollectionCardsAfterEdits(queryClient, guid),
  });

  const acceptInBackground = useMutation({
    mutationKey: [CARD_REVIEW_ACCEPT_MUTATION_KEY, guid],
    mutationFn: ({ kind, acceptedScanId }: CardReviewAccept) =>
      updateCollectionCard(guid, acceptedScanId, kind === "confirm" ? { confirmed: true } : { reviewed: true }),
    onMutate: async ({ kind, acceptedScanId }): Promise<CardCachePatchContext> => ({
      snapshot: await patchCardsInCaches(queryClient, guid, [acceptedScanId], reviewedCardPatch(kind)),
    }),
    onSettled: () => invalidateCollectionCardsAfterEdits(queryClient, guid),
    onError: (_error, _variables, context) => {
      if (context) restoreCardCaches(queryClient, context.snapshot);
      AccessibilityInfo.announceForAccessibility(t("cardDetail.reviewAcceptFailed"));
    },
  });
  const reviewAcceptStates = useMutationState<CardReviewAcceptState>({
    filters: { mutationKey: [CARD_REVIEW_ACCEPT_MUTATION_KEY, guid] },
    select: (mutation) => ({
      status: mutation.state.status,
      variables: mutation.state.variables as CardReviewAccept | undefined,
    }),
  });
  const latestReviewAccept = reviewAcceptStates.at(-1);
  const failedReviewAccept = latestReviewAccept?.status === "error" ? latestReviewAccept.variables : undefined;

  const toggleTag = useMutation({
    mutationFn: ({ tag, enabled }: CardTagToggle) =>
      setCollectionCardTags(guid, { scanIds: [scanId], tags: [tag], enabled }),
    onMutate: async ({ tag, enabled }: CardTagToggle) => {
      await queryClient.cancelQueries({ queryKey: ["collection-card", guid] });
      const snapshot = snapshotCardCaches(queryClient, guid);
      setCardTagsInCaches(queryClient, guid, [scanId], [tag], enabled);
      return { snapshot };
    },
    onSuccess: (_result, toggle) =>
      AccessibilityInfo.announceForAccessibility(
        t(toggle.enabled ? "recovery.tagAdded" : "recovery.tagRemoved", { tag: t(`cardTags.names.${toggle.tag}`) }),
      ),
    onError: (_error, _toggle, context) => {
      if (context) restoreCardCaches(queryClient, context.snapshot);
      setSheet((openSheet) => (openSheet === "tags" ? null : openSheet));
      AccessibilityInfo.announceForAccessibility(t("cardTags.saveFailed"));
    },
    onSettled: () => invalidateCollectionCardsAfterEdits(queryClient, guid),
  });

  const deleteCards = useCardDeletion();

  const { targetCollections, moveToCollection } = useMoveCardsToCollection({
    sourceCollectionGuid: guid,
    onMoved: () => router.back(),
  });

  const refreshAfterLocationChange = () => {
    void queryClient.invalidateQueries({ queryKey: ["storage-locations"] });
    invalidateCollectionCards(queryClient, guid);
  };

  const restoreLocation = useMutation({
    mutationFn: (previousLocationGuid: string | null) =>
      previousLocationGuid
        ? moveCardsToStorageLocation(previousLocationGuid, [scanId])
        : removeCardsFromStorageLocations([scanId]).then(() => undefined),
    onSuccess: () => AccessibilityInfo.announceForAccessibility(t("recovery.restored")),
    onError: (error) => showToast({ message: errorMessageWithReason(t("recovery.undoFailed"), error, t), tone: "destructive" }),
    onSettled: refreshAfterLocationChange,
  });

  const moveToLocation = useMutation({
    mutationFn: (locationGuid: string) => moveCardsToStorageLocation(locationGuid, [scanId]),
    onMutate: () => ({ previousLocationGuid: storage.data?.guid ?? null }),
    onSuccess: (_result, locationGuid, context) => {
      refreshAfterLocationChange();
      router.back();
      const locationName = (locations.data ?? []).find((location) => location.guid === locationGuid)?.name ?? "";
      showToast({
        message: t("recovery.movedTo", { name: locationName }),
        durationMs: TOAST_UNDO_DURATION_MS,
        action: { label: t("recovery.undo"), onPress: () => restoreLocation.mutate(context.previousLocationGuid) },
      });
    },
    onError: () => AccessibilityInfo.announceForAccessibility(t("storage.actionFailed")),
  });

  const shareCardLink = useShareCardLink();
  const actionMenuOptions = [
    ...(reviewMode ? [] : [{ value: CARD_DETAIL_SHARE_ACTION, label: t("cardDetail.share") }]),
    { value: "collection", label: t("storage.moveToCollection") },
    ...(canMoveToLocation
      ? [{ value: "location", label: storage.data ? t("storage.moveToOtherLocation") : t("storage.moveToLocation") }]
      : []),
    ...(reviewMode ? [] : [{ value: CARD_DETAIL_REMOVE_ACTION, label: t("cardDetail.remove") }]),
  ];

  const isDiscardingDraftRef = useRef(false);
  usePreventRemove(isDirty && !saveDraft.isPending, ({ data }) => {
    if (isDiscardingDraftRef.current) {
      navigation.dispatch(data.action);
      return;
    }
    Alert.alert(t("common.discardTitle"), t("cardDetail.discardDescription"), [
      { text: t("common.keepEditing"), style: "cancel" },
      {
        text: t("common.discard"),
        style: "destructive",
        onPress: () => {
          isDiscardingDraftRef.current = true;
          form.reset(serverValues, DISCARD_RESET_OPTIONS);
          navigation.dispatch(data.action);
        },
      },
    ]);
  });

  const goToNextInReview = async (leavingCard: "accepted" | "skipped" = "accepted") => {
    if (returnsToReviewDeck) {
      router.back();
      return;
    }
    const finishReview = () => {
      router.back();
      if (leavingCard === "accepted") showToast({ message: t("cardDetail.reviewCompleteTitle"), tone: "success" });
    };
    if (storageReview && storageGuid) {
      const context = await queryClient
        .fetchQuery({ ...storageLocationCardContextQueryOptions(storageGuid, scanId, true), staleTime: 0 })
        .catch(() => storageContext.data ?? null);
      const next = context?.next ?? (await fetchFirstUnreviewedStorageCard(storageGuid).catch(() => null));
      if (next && next.scanId !== scanId) {
        router.replace({
          pathname: "/card/[scanId]",
          params: { scanId: next.scanId, guid: next.collectionGuid, review: "1", storage: storageGuid },
        });
      } else {
        finishReview();
      }
      return;
    }
    if (intakeReview && intakeGuid) {
      const context = await queryClient
        .fetchQuery({ ...intakeReviewCardContextQueryOptions(intakeGuid, scanId, true), staleTime: 0 })
        .catch(() => intakeContext.data ?? null);
      const next =
        context?.next ?? (await loadIntakeReviewCardPage(intakeGuid, 0).catch(() => [])).find((card) => card.scanId !== scanId);
      if (next && next.scanId !== scanId) {
        router.replace({
          pathname: "/card/[scanId]",
          params: { scanId: next.scanId, guid: next.collectionGuid, review: "1", intake: intakeGuid },
        });
      } else {
        finishReview();
      }
      return;
    }
    if (nextScanId) {
      router.replace({ pathname: "/card/[scanId]", params: { scanId: nextScanId, guid, review: "1" } });
    } else {
      finishReview();
    }
  };

  const applyCorrection = async (selected: PlayingCard) => {
    if (!entry) return;
    if (
      needsCardCorrectionConfirmation(orgSettings.data, entry.card, selected) &&
      !(await confirmCardCorrection(t, entry.card, selected))
    ) {
      return;
    }
    setMatchesOpenState({ scanId, isOpen: false });
    await correction.correct(entry, selected);
    setEditing(false);
    if (reviewMode) await goToNextInReview();
  };

  const acceptInReview = async () => {
    const kind = canConfirm ? "confirm" : "review";
    if (isScopedReview) {
      await markCorrect.mutateAsync(kind);
      await goToNextInReview();
      return;
    }
    acceptInBackground.mutate({ kind, acceptedScanId: scanId });
    await goToNextInReview();
  };

  const tokenBacksToChoose =
    showsTokenBackPrompts && entry && !isDirty && needsTokenBackChoice(entry) ? (entry.card.tokenBacks ?? []) : [];
  const chooseTokenBack = (tokenBack: string) => {
    if (!serverValues) return;
    saveDraft.mutate(
      { values: { ...serverValues, stamp: tokenBack }, dirtyFields: { stamp: true } },
      { onSuccess: () => (reviewMode ? void goToNextInReview() : undefined) },
    );
  };
  const chooseNoTokenBack = () => {
    if (reviewMode) void acceptInReview();
    else markCorrect.mutate("review");
  };

  const skipInReview = () => {
    AccessibilityInfo.announceForAccessibility(t("cardDetail.skipped"));
    void goToNextInReview("skipped");
  };

  const saveDraftAndAcceptInReview = form.handleSubmit(async (values) => {
    await saveDraft.mutateAsync({ values, dirtyFields: { ...form.formState.dirtyFields } });
    await acceptInReview();
  });

  const showReviewGrid = () => {
    saveReviewLayout("grid");
    router.replace({
      pathname: "/review-grid",
      params: storageReview ? { storage: storageGuid } : intakeReview ? { intake: intakeGuid } : { guid },
    });
  };

  const removeCards = () => {
    deleteCards({ collectionGuid: guid, scanIds: [scanId] });
    router.back();
  };

  const storedLocation = storage.data
    ? { name: storage.data.name, slot: formatStorageSlot(storage.data.position, storage.data.batchSize) }
    : null;
  const binNumberWhileInBin =
    !storedLocation && entry?.binNumber != null && !entry.isBinEmptied ? entry.binNumber : null;
  const headerLocation: CardDetailHeaderLocation | null = storedLocation
    ? {
        icon: "storage",
        label: `${storedLocation.name} · ${t("storage.position", { position: storedLocation.slot })}`,
        accessibilityLabel: t("storage.storedIn", { name: storedLocation.name, position: storedLocation.slot }),
      }
    : binNumberWhileInBin != null
      ? { icon: "sorter", label: t("cards.bin", { number: binNumberWhileInBin }) }
      : null;
  const openStorageLocation = () => {
    if (!storage.data) return;
    router.back();
    router.push({ pathname: "/storage/[guid]", params: { guid: storage.data.guid } });
  };
  const statuses: CardDetailStatus[] = entry
    ? [
        ...(!isReviewed && canConfirm
          ? [{ key: "needsReview", icon: "warning" as const, label: t("cards.needsReview"), tone: "warning" as const }]
          : []),
        ...(entry.corrected
          ? [{ key: "corrected", icon: "edit" as const, label: setTagName("corrected"), tone: "secondary" as const }]
          : []),
        ...(tagsSet.includes(READY_TO_LIST_CARD_TAG)
          ? [{ key: "readyToList", icon: "store" as const, label: setTagName(READY_TO_LIST_CARD_TAG), tone: "info" as const }]
          : []),
        ...listedOnMarketplaces.map(({ marketplace }) => ({
          key: `listed:${marketplace.key}`,
          icon: "store" as const,
          label: t("cards.listedOnMarketplace", { marketplace: marketplace.name }),
          tone: "success" as const,
        })),
      ]
    : [];
  const copyPosition = position.data?.entry.scanId === scanId ? position.data : null;
  const copyLabel = copyPosition
    ? t("cardDetail.copyOf", { index: copyPosition.copyIndex + 1, count: copyPosition.copyCount })
    : "";
  const tagsValue = tagsSet.length > 0 ? tagsSet.map(setTagName).join(", ") : t("cardDetail.noTags");

  const bottomActions = editing ? (
    <Button style={{ flex: 1 }} variant="secondary" label={t("common.cancel")} onPress={() => setEditing(false)} />
  ) : isDirty ? (
    <>
      <AppText size="xs" tone="secondary" style={{ flex: 1, alignSelf: "center" }}>
        {t("common.unsavedChanges")}
      </AppText>
      <Button variant="ghost" label={t("common.discard")} disabled={saveDraft.isPending} onPress={discardDraft} />
      {entry && reviewMode ? (
        <Button
          icon="check"
          label={t("cardDetail.saveAndNext")}
          loading={saveDraft.isPending || markCorrect.isPending}
          onPress={() => void saveDraftAndAcceptInReview().catch(() => {})}
        />
      ) : (
        <Button label={t("common.save")} loading={saveDraft.isPending} onPress={submitDraft} />
      )}
    </>
  ) : entry && reviewMode ? (
    <>
      <Button
        variant="secondary"
        label={t("cardDetail.skip")}
        accessibilityHint={t("cardDetail.skipHint")}
        disabled={markCorrect.isPending}
        onPress={skipInReview}
      />
      <Button
        style={{ flex: 1 }}
        icon="check"
        label={nextScanId && !returnsToReviewDeck ? t("cardDetail.acceptNext") : t("cardDetail.acceptFinish")}
        loading={markCorrect.isPending}
        onPress={() => void acceptInReview()}
      />
    </>
  ) : entry && canConfirm ? (
    <Button
      style={{ flex: 1 }}
      icon="check"
      label={t("cardDetail.markCorrect")}
      loading={markCorrect.isPending}
      onPress={() => {
        setMatchesOpenState({ scanId, isOpen: false });
        markCorrect.mutate("confirm");
      }}
    />
  ) : null;

  const cardDetailSubtitle =
    scopedReviewContext
      ? t("cardDetail.reviewProgress", { index: scopedReviewContext.index + 1, total: scopedReviewContext.total })
      : reviewMode && position.data
        ? t("cardDetail.reviewProgress", { index: position.data.index + 1, total: position.data.total })
        : card?.typeLine;
  const printing = card
    ? [
        card.rarity ? rarityLabel(card.rarity) : null,
        card.setName && card.setName.toUpperCase() !== card.set.toUpperCase()
          ? `${card.setName} (${card.set.toUpperCase()})`
          : card.set.toUpperCase(),
        card.collectorNumber ? `#${card.collectorNumber}` : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : null;

  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader
        title={isShowingActivity ? t("cardActivity.title") : editing ? t("cardDetail.correctCard") : undefined}
        subtitle={isShowingActivity || editing ? card?.name : undefined}
        actions={
          isShowingActivity ? (
            <View style={{ flexDirection: "row", gap: SPACING.sm }}>
              <IconButton
                icon="refresh"
                accessibilityLabel={t("cardActivity.refresh")}
                onPress={() => void queryClient.invalidateQueries({ queryKey: [CARD_ACTIVITY_QUERY_KEY, scanId] })}
              />
              <IconButton
                icon="close"
                accessibilityLabel={t("cardActivity.backToDetails")}
                onPress={() => setActivityScanId(null)}
              />
            </View>
          ) : !editing && entry ? (
            <View style={{ flexDirection: "row", gap: SPACING.sm }}>
              {reviewMode && !returnsToReviewDeck ? (
                <IconButton icon="layout" accessibilityLabel={t("reviewGrid.layoutGrid")} onPress={showReviewGrid} />
              ) : null}
              {canShowActivity ? (
                <IconButton icon="clock" accessibilityLabel={t("cardActivity.show")} onPress={() => setActivityScanId(scanId)} />
              ) : null}
              {reviewMode ? null : (
                <IconButton icon="edit" accessibilityLabel={t("cardDetail.correctCard")} onPress={() => setEditing(true)} />
              )}
              {reviewMode ? (
                <IconButton icon="trash" accessibilityLabel={t("cardDetail.remove")} onPress={removeCards} />
              ) : null}
              <IconButton icon="more" accessibilityLabel={t("cardDetail.actions")} onPress={() => setSheet("actions")} />
            </View>
          ) : !editing && position.isPending ? (
            <View style={{ flexDirection: "row", gap: SPACING.sm }}>
              {Array.from({ length: CARD_DETAIL_HEADER_ACTION_COUNT }).map((_, index) => (
                <Skeleton key={index} width={PAGE_HEADER_ICON_BUTTON_SIZE} height={PAGE_HEADER_ICON_BUTTON_SIZE} radius={RADIUS.full} />
              ))}
            </View>
          ) : null
        }
      />
      <CardSwipeNavigation neighbours={editing || isShowingActivity ? null : neighbours} onOpen={openNeighbour}>
        <PinnedActionsLayout actions={isShowingActivity ? undefined : bottomActions} actionsDirection="row">
          {shareCardLink.isError ? (
            <Callout
              tone="destructive"
              title={t("cardDetail.shareLinkFailed")}
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  label={t("recovery.retry")}
                  loading={shareCardLink.isPending}
                  onPress={() => shareCardLink.mutate(scanId)}
                />
              }
            />
          ) : null}
          {shareScanImage.isError ? <Callout tone="destructive" title={t("cardDetail.downloadPhotoFailed")} /> : null}
          {position.isError ? (
            <Callout
              tone="destructive"
              title={t("cardDetail.loadFailed")}
              action={<Button size="sm" variant="secondary" label={t("recovery.retry")} onPress={() => void position.refetch()} />}
              error={position.error}
            />
          ) : null}
          {saveDraft.isError ? (
            <Callout
              tone="destructive"
              title={t("cardDetail.saveFailed")}
              error={saveDraft.error}
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  label={t("recovery.retry")}
                  loading={saveDraft.isPending}
                  onPress={() => (isDirty || !saveDraft.variables ? void submitDraft() : saveDraft.mutate(saveDraft.variables))}
                />
              }
            />
          ) : markCorrect.isError ? (
            <Callout
              tone="destructive"
              title={t("cardDetail.saveFailed")}
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  label={t("recovery.retry")}
                  loading={markCorrect.isPending}
                  onPress={() => markCorrect.variables && markCorrect.mutate(markCorrect.variables)}
                />
              }
            />
          ) : null}
          {failedReviewAccept ? (
            <Callout
              tone="destructive"
              title={t("cardDetail.reviewAcceptFailed")}
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  label={t("recovery.retry")}
                  onPress={() => acceptInBackground.mutate(failedReviewAccept)}
                />
              }
            />
          ) : null}
          {toggleTag.isError ? (
            <Callout
              tone="destructive"
              title={t("cardTags.saveFailed")}
              error={toggleTag.error}
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  label={t("recovery.retry")}
                  loading={toggleTag.isPending}
                  onPress={() => toggleTag.variables && toggleTag.mutate(toggleTag.variables)}
                />
              }
            />
          ) : null}
          {moveToLocation.isError ? (
            <Callout
              tone="destructive"
              title={t("storage.actionFailed")}
              error={moveToLocation.error}
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  label={t("recovery.retry")}
                  loading={moveToLocation.isPending}
                  onPress={() => moveToLocation.variables && moveToLocation.mutate(moveToLocation.variables)}
                />
              }
            />
          ) : null}
          {moveToCollection.isError ? (
            <Callout
              tone="destructive"
              title={t("storage.moveToCollectionFailed")}
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  label={t("recovery.retry")}
                  loading={moveToCollection.isPending}
                  onPress={() => moveToCollection.variables && moveToCollection.mutate(moveToCollection.variables)}
                />
              }
            />
          ) : null}

          {editing && card ? (
            <CardCorrectionSearch
              scope={{ collectionGuid: guid }}
              initialQuery={card.name}
              disabled={correction.isPending}
              onSelect={(selected) => void applyCorrection(selected)}
            />
          ) : isShowingActivity ? (
            <CardActivityTimeline collectionGuid={guid} scanId={scanId} />
          ) : !card && position.isPending ? (
            <CardDetailSkeleton variant="copy" />
          ) : (
            <>
              {neighbours && isScreenReaderEnabled ? (
                <CardNeighbourButtons neighbours={neighbours} onOpen={openNeighbour} />
              ) : null}
              <View style={{ gap: SPACING.md }}>
                <CardDetailHeader
                  name={card?.name ?? t("cardDetail.fallbackTitle")}
                  printing={printing}
                  subtitle={cardDetailSubtitle}
                  price={price}
                  showsPrice={!!card}
                  location={headerLocation}
                  statuses={statuses}
                  thumbnail={
                    reviewMode || !card
                      ? null
                      : {
                          imageUrl: referenceSources.imageUrl ?? frontCapturedUrl ?? null,
                          placeholderUrl: referenceSources.imageUrl ? referenceSources.placeholderUrl : null,
                          accessibilityLabel: card.name,
                          onPress:
                            allViewerImages.length > 0
                              ? () => openImageViewerAt(referenceSources.imageUrl ?? frontCapturedUrl)
                              : undefined,
                        }
                  }
                />
                {finishOptionsToChoose.length > 0 ? (
                  <FinishChoicePrompt
                    finishOptions={finishOptionsToChoose}
                    disabled={saveDraft.isPending}
                    onChoose={chooseFinish}
                  />
                ) : null}
                {tokenBacksToChoose.length > 0 ? (
                  <TokenBackPrompt
                    tokenBacks={tokenBacksToChoose}
                    disabled={saveDraft.isPending || markCorrect.isPending}
                    onChoose={chooseTokenBack}
                    onChooseNone={chooseNoTokenBack}
                  />
                ) : null}
                {entry ? (
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
                    <CardAttributeChip
                      label={draftConditionLabel}
                      accessibilityLabel={`${t("cardDetail.condition")}: ${draftConditionLabel}`}
                      onPress={() => setSheet("condition")}
                    />
                    <CardAttributeChip
                      label={draftFoil ?? t("cardDetail.foilNone")}
                      accessibilityLabel={`${t("cardDetail.finish")}: ${draftFoil ?? t("cardDetail.foilNone")}`}
                      icon={draftFoil ? "sparkles" : undefined}
                      onPress={() => setSheet("foil")}
                    />
                    <CardAttributeChip
                      label={LANGUAGE_LABELS[draftLanguage] ?? draftLanguage}
                      accessibilityLabel={`${t("cardDetail.language")}: ${LANGUAGE_LABELS[draftLanguage] ?? draftLanguage}`}
                      accessibilityHint={languageUnavailableMessage ?? undefined}
                      onPress={() => setSheet("language")}
                    />
                    {stampOptions.length > 0 ? (
                      <CardAttributeChip
                        label={draftStamp ?? stampNoneLabel}
                        accessibilityLabel={`${stampLabel}: ${draftStamp ?? stampNoneLabel}`}
                        onPress={() => setSheet("stamp")}
                      />
                    ) : null}
                    <CardAttributeChip
                      label={tagsSet.length > 0 ? tagsValue : t("cardTags.title")}
                      accessibilityLabel={`${t("cardTags.title")}: ${tagsValue}`}
                      disabled={toggleTag.isPending}
                      onPress={() => setSheet("tags")}
                    />
                    {copyPosition && copyPosition.copyCount > 1 ? (
                      <CardAttributeChip label={copyLabel} accessibilityLabel={copyLabel} />
                    ) : null}
                  </View>
                ) : null}
                {languageUnavailableMessage ? (
                  <AppText size="xs" tone="destructive" accessibilityRole="alert" accessibilityLiveRegion="assertive">
                    {languageUnavailableMessage}
                  </AppText>
                ) : null}
              </View>
              {entry && card?.isMissingFromCatalog ? (
                <Callout
                  tone="warning"
                  title={t("cardDetail.catalogCardRemovedTitle")}
                  description={t("cardDetail.catalogCardRemovedDescription", { name: card.name })}
                  action={
                    reviewMode ? undefined : (
                      <Button
                        size="sm"
                        variant="secondary"
                        label={t("cardDetail.catalogCardRemovedAction")}
                        onPress={() => setEditing(true)}
                      />
                    )
                  }
                />
              ) : null}

              {reviewMode ? (
                <View style={{ flexDirection: "row", gap: SPACING.md, alignItems: "flex-start" }}>
                  {showCaptured ? (
                    <View style={{ flex: 1, gap: 6 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                        <AppText size="xs" tone="secondary">
                          {showsCapturedBackSide ? t("cardDetail.capturedBackSide") : t("cardDetail.capturedScan")}
                        </AppText>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                          {capturedUrl ? (
                            <IconButton
                              icon="download"
                              variant="plain"
                              size={32}
                              disabled={shareScanImage.isPending}
                              accessibilityLabel={t("cardDetail.downloadPhoto")}
                              onPress={() => downloadCapturedSide(showsCapturedBackSide ? "back" : "front")}
                            />
                          ) : null}
                          {capturedBackUrl ? (
                            <IconButton
                              icon="switchSides"
                              variant="plain"
                              size={32}
                              selected={showsCapturedBackSide}
                              accessibilityLabel={
                                showsCapturedBackSide ? t("cardDetail.showFrontSide") : t("cardDetail.showBackSide")
                              }
                              onPress={() => setBackSideScanId(showsCapturedBackSide ? null : scanId)}
                            />
                          ) : null}
                        </View>
                      </View>
                      <CardImageFrame
                        onPress={capturedUrl ? () => openImageViewerAt(capturedUrl) : undefined}
                        accessibilityLabel={
                          showsCapturedBackSide ? t("cardDetail.capturedBackSideAlt") : t("cardDetail.capturedScan")
                        }
                      >
                        {capturedUrl ? (
                          <ScanPhoto imageUrl={capturedUrl} />
                        ) : (
                          <Skeleton height="100%" radius={0} />
                        )}
                      </CardImageFrame>
                    </View>
                  ) : null}
                  <CardDetailArt
                    card={card}
                    caption={showCaptured ? t("cardDetail.matchedCard") : undefined}
                    onOpenImage={(reference) => openImageViewerAt(reference.imageUrl)}
                  />
                </View>
              ) : null}
              <CardImageViewer
                visible={!!viewerImages}
                images={viewerImages ?? []}
                initialIndex={viewerIndex}
                onClose={() => setViewerImages(null)}
              />

              {candidates.length > 1 ? (
                <View
                  style={{
                    gap: SPACING.sm,
                    padding: CANDIDATE_SECTION_PADDING,
                    borderRadius: SURFACE_RADIUS,
                    backgroundColor: colors.card,
                  }}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t("cardDetail.similarMatchesCount", { count: candidates.length })}
                    accessibilityState={{ expanded: areMatchesOpen }}
                    onPress={() => setMatchesOpenState({ scanId, isOpen: !areMatchesOpen })}
                  >
                    <SectionHeader
                      title={t("cardDetail.similarMatches")}
                      action={
                        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
                          <Pill label={String(candidates.length)} />
                          <Icon name={areMatchesOpen ? "collapse" : "expand"} size={16} color={colors.foregroundSecondary} />
                        </View>
                      }
                    />
                  </Pressable>
                  {areMatchesOpen ? (
                    <>
                      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: SPACING.sm }}>
                        <AppText size="sm" tone="secondary" style={{ flex: 1 }}>
                          {t("cardDetail.similarMatchesHint")}
                        </AppText>
                        <IconButton
                          icon={showsLargeCandidates ? "zoomOut" : "zoomIn"}
                          variant="plain"
                          accessibilityLabel={t("cardDetail.largerMatchCards")}
                          selected={showsLargeCandidates}
                          onPress={toggleLargeCandidates}
                        />
                      </View>
                      <CandidateStrip
                        candidates={candidates}
                        condition={draftCondition}
                        thumbWidth={showsLargeCandidates ? CANDIDATE_THUMB_WIDTH : CANDIDATE_THUMB_SMALL_WIDTH}
                        selectedId={card?.id}
                        selectedLabel={t("cardDetail.currentMatch")}
                        disabled={correction.isPending}
                        onSelect={(selected) => {
                          if (selected.id !== card?.id) void applyCorrection(selected);
                        }}
                      />
                    </>
                  ) : null}
                </View>
              ) : null}

              {reviewMode && entry ? (
                <View style={{ gap: SPACING.sm }}>
                  <SectionHeader title={t("cardDetail.correctCard")} />
                  <CardCorrectionSearch
                    key={`${scanId}:${entry.card.id}`}
                    inline
                    scope={{ collectionGuid: guid }}
                    initialQuery={entry.card.name}
                    disabled={correction.isPending}
                    onSelect={(selected) => void applyCorrection(selected)}
                  />
                </View>
              ) : null}

              {card ? (
                <CardDetailInfoSections
                  card={card}
                  gameKey={collection?.game?.key}
                  lang={collection?.lang}
                  isFoil={draftFoil != null}
                  foilType={draftFoil}
                  stamp={draftStamp}
                  condition={draftCondition}
                  pricingSection={
                    entry && hasBusinessTools ? (
                      <CardPricingSection
                        pricing={cardPricing.data}
                        isLoading={cardPricing.isFetching}
                        isLoadError={cardPricing.isError}
                        onRetryLoad={() => void cardPricing.refetch()}
                        canEditSellRule={canEditSellRule}
                        onEditSellRule={() => setIsSellPriceSheetOpen(true)}
                        costField={
                          canEditCosts && cardPricing.data && !isInOpenOpenedProductBuy ? (
                            <Surface>
                              <DecimalTextField
                                label={t(
                                  cardPricing.data.isInOpenIntake ? "cardDetail.pricing.intakeOffer" : "cardDetail.pricing.cost",
                                  { currency: cardPricing.data.currency },
                                )}
                                placeholder={t("cardDetail.pricePaidEmpty")}
                                value={form.watch("acquisitionCost")}
                                onChange={(cost) => form.setValue("acquisitionCost", cost, { shouldDirty: true })}
                                error={
                                  errors.acquisitionCost ? translateFormErrorMessage(t, errors.acquisitionCost.message) : undefined
                                }
                              />
                            </Surface>
                          ) : null
                        }
                      />
                    ) : null
                  }
                  afterPriceDetails={
                    entry && listedOnMarketplaces.length > 0 ? (
                      <ListGroup>
                        {listedOnMarketplaces.map(({ marketplace, listedAt }) => {
                          const listingUrl = marketplaceSellerListingUrl(marketplace.key, card);
                          return (
                            <ListRow
                              key={marketplace.key}
                              icon="store"
                              title={t("cards.listedOnMarketplace", { marketplace: marketplace.name })}
                              value={formatDateTime(listedAt, i18n.language)}
                              accessibilityHint={
                                listingUrl ? t("cards.openMarketplaceListing", { marketplace: marketplace.name }) : undefined
                              }
                              onPress={listingUrl ? () => void Linking.openURL(listingUrl) : undefined}
                            />
                          );
                        })}
                      </ListGroup>
                    ) : null
                  }
                />
              ) : null}

              {printingsGame && card ? (
                <CardPrintingsGrid
                  game={printingsGame}
                  openedCardId={card.id}
                  selectedCardId={card.id}
                  onSelect={(selected) => void applyCorrection(selected)}
                />
              ) : null}

              {entry && (storedLocation || binNumberWhileInBin != null || canMoveToLocation) ? (
                <CollapsibleSection title={t("cardDetail.location")} initiallyOpen>
                  <ListGroup>
                    {storedLocation ? (
                      <ListRow
                        icon="storage"
                        title={storedLocation.name}
                        value={t("storage.position", { position: storedLocation.slot })}
                        valueAccessibilityLabel={t("storage.storedIn", {
                          name: storedLocation.name,
                          position: storedLocation.slot,
                        })}
                        onPress={openStorageLocation}
                      />
                    ) : binNumberWhileInBin != null ? (
                      <ListRow icon="sorter" title={t("cards.bin", { number: binNumberWhileInBin })} />
                    ) : null}
                    {canMoveToLocation ? (
                      <ListRow
                        icon="transfer"
                        title={storedLocation ? t("storage.moveToOtherLocation") : t("storage.moveToLocation")}
                        disabled={moveToLocation.isPending}
                        onPress={() => setSheet("location")}
                      />
                    ) : null}
                  </ListGroup>
                  {binNumberWhileInBin != null ? (
                    <Surface style={{ gap: SPACING.sm }}>
                      <AppText size="sm" weight="medium" tone="secondary">
                        {t("cardDetail.binLocation")}
                      </AppText>
                      <BinLocationDiagram binNumber={binNumberWhileInBin} />
                      {routeReasonMessage ? (
                        <AppText size="sm" tone="secondary">
                          {t(`cards.routeReason.${routeReasonMessage.key}`, routeReasonMessage.values)}
                        </AppText>
                      ) : null}
                    </Surface>
                  ) : null}
                </CollapsibleSection>
              ) : null}

              {hasScanOrigin || (entry && origin.isLoading) ? (
                <CollapsibleSection title={t("cardDetail.thisScan")}>
                  {origin.data && hasScanOrigin ? (
                    <ListGroup>
                      {origin.data.scannedAt ? (
                        <ListRow
                          icon="clock"
                          title={t("cardDetail.scanOrigin.scannedAt")}
                          value={formatDateTime(origin.data.scannedAt, i18n.language)}
                        />
                      ) : null}
                      {origin.data.scannedBy ? (
                        <ListRow icon="account" title={t("cardDetail.scanOrigin.scannedBy")} value={origin.data.scannedBy.name} />
                      ) : null}
                      {origin.data.device ? (
                        <ListRow
                          icon="sorter"
                          title={t("cardDetail.scanOrigin.sorter")}
                          value={
                            origin.data.device.isDeleted
                              ? t("cardDetail.scanOrigin.deletedSorter", { name: origin.data.device.name })
                              : origin.data.device.name
                          }
                        />
                      ) : null}
                    </ListGroup>
                  ) : null}
                </CollapsibleSection>
              ) : null}

              {hasSorterTools && !reviewMode && entry && card && collection?.game ? (
                <CardSortTestRow
                  collection={collection}
                  subject={{
                    card,
                    isFoil: draftFoil != null,
                    foilType: draftFoil,
                    stamp: draftStamp,
                    scannedBinNumber: entry.binNumber ?? undefined,
                  }}
                />
              ) : null}
            </>
          )}
        </PinnedActionsLayout>
      </CardSwipeNavigation>

      {cardPricing.data && canEditSellRule ? (
        <CardSellPriceSheet
          visible={isSellPriceSheetOpen}
          pricing={cardPricing.data}
          onClose={() => setIsSellPriceSheetOpen(false)}
        />
      ) : null}
      <OptionSheet
        visible={sheet === "actions"}
        title={t("cardDetail.actions")}
        options={actionMenuOptions}
        selected={[]}
        onSelect={(value) => {
          if (value === CARD_DETAIL_SHARE_ACTION) {
            setSheet(null);
            shareCardLink.mutate(scanId);
            return;
          }
          if (value === CARD_DETAIL_REMOVE_ACTION) {
            setSheet(null);
            removeCards();
            return;
          }
          setSheet(CARD_DETAIL_MENU_SHEETS.find((menuSheet) => menuSheet === value) ?? null);
        }}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === "foil"}
        title={t("cardDetail.finish")}
        options={[
          { value: "", label: t("cardDetail.foilNone") },
          ...foilOptions.map((type) => ({ value: type, label: type })),
        ]}
        selected={[draftFoil ?? ""]}
        onSelect={(value) => {
          form.setValue("foilType", value === "" ? null : value, { shouldDirty: true });
          setSheet(null);
        }}
        onClose={() => setSheet(null)}
      />
      {choosesOtherSide ? (
        <OtherSideSheet
          visible={sheet === "stamp"}
          sides={card?.tokenBacks ?? []}
          selectedSide={draftStamp}
          onChange={(side) => {
            form.setValue("stamp", side, { shouldDirty: true });
            setSheet(null);
          }}
          onClose={() => setSheet(null)}
        />
      ) : null}
      <OptionSheet
        visible={sheet === "stamp" && !choosesOtherSide}
        title={stampLabel}
        options={[
          { value: "", label: stampNoneLabel },
          ...stampOptions.map((option) => ({ value: option, label: option })),
        ]}
        selected={[draftStamp ?? ""]}
        onSelect={(value) => {
          form.setValue("stamp", value === "" ? null : value, { shouldDirty: true });
          setSheet(null);
        }}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === "condition"}
        title={t("cardDetail.condition")}
        options={conditionGrades.choices.map((choice) => ({ value: choice.value, label: choice.label }))}
        selected={[draftConditionGrade]}
        onSelect={(value) => {
          const fields = conditionGrades.fieldsOfGrade(value);
          if (fields) {
            form.setValue("condition", fields.condition, { shouldDirty: true });
            form.setValue("cardmarketCondition", fields.cardmarketCondition, { shouldDirty: true });
          }
          setSheet(null);
        }}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === "language"}
        title={t("cardDetail.language")}
        options={languageOptions.map((value) => ({ value, label: LANGUAGE_LABELS[value] ?? value }))}
        selected={[draftLanguage]}
        onSelect={(value) => {
          setSheet(null);
          void chooseLanguage(value).then((isAvailable) => {
            if (isAvailable === false) {
              AccessibilityInfo.announceForAccessibility(
                t("cardDetail.languagePrintingUnavailable", { language: LANGUAGE_LABELS[value] ?? value }),
              );
            }
          });
        }}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === "tags"}
        title={t("cardTags.title")}
        options={availableTags.map((tag) => ({ value: tag, label: setTagName(tag) }))}
        selected={tagsSet}
        onSelect={(value) => {
          const tag = availableTags.find((candidate) => candidate === value);
          if (tag) toggleTag.mutate({ tag, enabled: !tagsSet.includes(tag) });
        }}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === "collection"}
        title={t("storage.moveToCollection")}
        emptyMessage={t("cardDetail.noCollectionsToMoveTo")}
        options={targetCollections.map((target) => ({ value: target.guid, label: target.name, titleIcon: privateTitleIcon(target, t) }))}
        selected={[]}
        searchPlaceholder={t("storage.searchCollections")}
        onSelect={async (targetCollectionGuid) => {
          setSheet(null);
          const confirmed = await confirmMoveToCollection({ targetCollectionGuid, sourceCollectionGuids: [guid] });
          if (confirmed) moveToCollection.mutate({ scanIds: [scanId], targetCollectionGuid });
        }}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === "location"}
        title={t("storage.moveToLocation")}
        emptyMessage={t("cardDetail.noLocationsToMoveTo")}
        options={moveTargets.map((location) => ({ value: location.guid, label: location.name, titleIcon: privateTitleIcon(location, t) }))}
        selected={[]}
        searchPlaceholder={t("storage.searchLocations")}
        onSelect={async (locationGuid) => {
          setSheet(null);
          const confirmed = await confirmMoveToLocation({
            locationGuid,
            sourceLocationGuid: storage.data?.guid,
            sourceCollectionGuids: [guid],
          });
          if (confirmed) moveToLocation.mutate(locationGuid);
        }}
        onClose={() => setSheet(null)}
      />
    </View>
  );
}
