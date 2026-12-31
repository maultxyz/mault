import { binNumberWhileInBin, formatStorageSlot, hasAlternativeMatches, LANGUAGE_LABELS } from "@magic-vault/shared";
import { ScanPhoto } from "@/components/scan-photo";
import { FoilFinishBadge } from "@/features/cards/components/foil-finish-badge";
import { useCardAlternativeMatches } from "@/features/collections/api/use-card-alternative-matches";
import { useFoilOptions } from "@/features/cards/api/use-foil-options";
import {
  useCardDetailActions,
  useCardDetailCollection,
} from "@/features/cards/api/use-card-detail-scope";
import { HotkeyHint } from "@/components/hotkey-hint";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { HOTKEY_PRIORITY_OVERRIDE } from "@/lib/constants/hotkeys";
import { DeleteDialog } from "@/components/delete-dialog";
import { Badge } from "@/components/ui/badge";
import { Kbd } from "@/components/ui/kbd";
import { Button } from "@/components/ui/button";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { CardSortTestButton } from "@/features/bins/components/card-sort-test-button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ButtonGroup } from "@/components/ui/button-group";
import { Label } from "@/components/ui/label";
import { FinishChoicePrompt } from "@/features/cards/components/finish-choice-prompt";
import { TokenBackPrompt } from "@/features/cards/components/token-back-prompt";
import { OtherSideDialog } from "@/features/cards/components/other-side-dialog";
import { OtherSideField } from "@/features/cards/components/other-side-field";
import { useCardPricing } from "@/features/business/api/use-business";
import { CardPricingBlock } from "@/features/business/components/card-pricing-block";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BinLocationDiagram } from "@/features/bins/components/bin-location-diagram";
import {
  useScanBackImage,
  useScanImage,
} from "@/features/cards/api/use-scan-image";
import { CardCorrectionSearch } from "@/features/cards/components/card-correction-search";
import { CardSearchResultTile } from "@/features/cards/components/card-search-result-tile";
import {
  CardLocationSection,
  CardStorageLocationSection,
} from "@/features/storage/components/card-storage-location-section";
import { MoveToLocationDialog } from "@/features/storage/components/move-to-location-dialog";
import { useCardDetailMoveActions } from "@/features/cards/api/use-card-detail-move-actions";
import { CardScanOriginList } from "@/features/cards/components/card-scan-origin-list";
import { CardDetailArt } from "@/features/cards/components/card-detail-art";
import {
  CardPricesSection,
  CardRulesSection,
} from "@/features/cards/components/card-detail-sections";
import { CardDetailPrinting } from "@/features/cards/components/card-detail-printing";
import { CardDetailTitle } from "@/features/cards/components/card-detail-title";
import { CardDetailTopBarTitle } from "@/features/cards/components/card-detail-top-bar-title";
import { CardDetailMobileHeader } from "@/features/cards/components/card-detail-mobile-header";
import { CardStorageLocationRow } from "@/features/storage/components/card-storage-location-row";
import { cardStorageLocationQueryOptions } from "@/features/storage/api/storage-locations";
import { MobileListRow } from "@/components/mobile-list-row";
import { MOBILE_LIST_CLASS } from "@/lib/constants/nav";
import { useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { CardImageViewer } from "@/features/cards/components/card-image-viewer";
import { CardPrintingsSection } from "@/features/cards/components/card-printings-section";
import { CardAttributeBadgeMenu } from "@/features/cards/components/card-attribute-badge-menu";
import { CardAttributeChip } from "@/features/cards/components/card-attribute-chip";
import { FOIL_BADGE_CLASS } from "@/lib/constants/ui";
import { DownloadScanImageButton } from "@/features/cards/components/download-scan-image-button";
import { loadCollectionScanImageDownload } from "@/features/cards/api/scan-image-download";
import { StorageDeleteWarning } from "@/features/cards/components/storage-delete-warning";
import { CardTechnicalDetails } from "@/features/cards/components/card-technical-details";
import { OcrRegionCrops } from "@/features/cards/components/ocr-region-crops";
import { CardDetailViewModeMenu } from "@/features/cards/components/card-detail-view-mode-menu";
import { OcrRegionOverlay } from "@/features/cards/components/ocr-region-overlay";
import { CardDetailActionsSheet } from "@/features/cards/components/card-detail-actions-sheet";
import { DetailSection } from "@/features/cards/components/detail-section";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { CardActivityTimeline } from "@/features/cards/components/card-activity-timeline";
import { CardTagsMenu } from "@/features/cards/components/card-tags-menu";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  CARD_DETAIL_ACTION_BAR_CLASS,
  CARD_DETAIL_ACTION_ROW_CLASS,
  CARD_DETAIL_BODY_COLUMNS_CLASS,
  CARD_DETAIL_IMAGE_WIDTH_CLASS,
  CARD_DETAIL_IMAGES_CLASS,
  CARD_DETAIL_OVERLAY_IMAGES_CLASS,
  CARD_DETAIL_SCROLL_CLASS,
  CARD_DETAIL_SECTIONS_CLASS,
  CARD_DETAIL_TOP_BAR_CLASS,
  REVIEW_LAYOUT_WITH_SCAN_COLUMNS_CLASS,
  REVIEW_LAYOUT_WITHOUT_SCAN_COLUMNS_CLASS,
  LARGE_MATCH_CARD_WIDTH_CLASS,
  SIMILAR_MATCHES_ACCORDION_VALUE,
  SMALL_MATCH_CARD_WIDTH_CLASS,
  CARD_SWIPE_SURFACE_CLASS,
  FOCUS_REVEALED_CLASS,
} from "@/lib/constants/cards";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { useCardSwipeNavigation } from "@/features/cards/api/use-card-swipe-navigation";
import { useScrolledPast } from "@/hooks/use-scrolled-past";
import { CardDrawerContext } from "@/lib/card-drawer-context";
import { CardDetailOverlayContext } from "@/lib/card-detail-overlay-context";
import { useScannedCards } from "@/features/scanner/api/use-scanned-cards";
import {
  CARD_OCR_REGIONS_STORAGE_KEY,
  CARD_TECHNICAL_DETAILS_STORAGE_KEY,
  LARGE_MATCH_CARDS_STORAGE_KEY,
  REVIEW_OCR_REGIONS_HIDDEN_STORAGE_KEY,
} from "@/lib/constants/storage-keys";
import { cn } from "@/lib/utils";
import {
  CARD_LANGUAGES,
  cardFoilTypeOptions,
  unresolvedFinishOptions,
  DEFAULT_CARD_CONDITION,
  DEFAULT_CARD_LANGUAGE,
  isCardLanguage,
  OCR_REGIONS_BY_GAME_KEY,
  scanLanguage,
  tcgplayerConditionPriceFor,
  toCardCondition,
  type CardCondition,
  type CatalogGame,
  type PlayingCard,
  type PlayingCardWithDistance,
  cardStampLabelKeys,
  cardStampOptionsFor,
  needsTokenBackChoice,
  printingMarkRegionsFor,
  scanImageDownloadFileName,
  cardMarketplaceListings,
  marketplaceSellerListingUrl,
  type ScanImageSide,
} from "@magic-vault/shared";
import { useConditionGrades } from "@/hooks/use-condition-scale";
import { usePriceSource } from "@/hooks/use-price-source";
import { usePersistedFlag } from "@/hooks/use-persisted-state";
import { SaveBar } from "@/components/save-bar";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { useScanDraft } from "@/features/cards/api/use-scan-draft";
import { useLanguagePrintingCheck } from "@/features/cards/api/use-language-printing-check";
import { FieldError } from "@/components/ui/field";
import { toast } from "@/lib/toast";
import { useCardCorrectionConfirmation } from "@/features/cards/api/use-card-correction-confirmation";
import { useCopyCardShareLink } from "@/features/cards/api/use-copy-card-share-link";
import {
  IconAdjustmentsHorizontal,
  IconBox,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconChevronUp,
  IconChevronDown,
  IconDots,
  IconFolders,
  IconHistory,
  IconLayoutGrid,
  IconPencil,
  IconShare,
  IconSparkles,
  IconStack2,
  IconSwitchHorizontal,
  IconExternalLink,
  IconTag,
  IconTrash,
  IconX,
  IconAlertTriangle,
  IconZoomIn,
  IconZoomOut,
} from "@tabler/icons-react";
import { Callout } from "@/components/callout";
import { formatDateTime } from "@/lib/format";
import {
  cardDiagnosticsQueryOptions,
  cardScanOriginQueryOptions,
} from "@/features/collections/api/collections";
import {
  padFixedOcrRegions,
  scanRouteReasonMessage,
  toOcrOverlayRegions,
} from "@magic-vault/shared";
import { nextCycledOption } from "@/features/cards/lib/cycle-option";
import { useQuery } from "@tanstack/react-query";
import {
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import type {
  CardCorrectionOptions,
  CardDetailAttributePicker,
  CardDetailStatus,
  CardDetailMoveTarget,
  CardDetailPanelProps,
  CardImageViewerView,
} from "@/lib/interfaces/cards";

export function CardDetailPanel({
  scanId,
  onClose,
  onRemove,
  currentCard,
  alternativeMatches: givenAlternativeMatches,
  alternativeMatchCount,
  lowConfidenceMatch = false,
  wasCorrected = false,
  isReviewed = false,
  isAutoReviewed = false,
  marketplaceListings,
  isReadyToList,
  storageLocation,
  isFoil = false,
  foilType,
  stamp,
  condition,
  cardmarketCondition,
  language,
  binNumber: scannedBinNumber,
  isBinEmptied,
  routeReason,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
  currentIndex,
  total,
  copyIndex,
  copyCount,
  reviewMode = false,
  onReviewComplete,
  onShowReviewGrid,
  onReviewed,
  extraActions,
  onRemoveShortcut,
  startsWithOcrRegionsHidden = false,
}: CardDetailPanelProps) {
  const { t } = useTranslation("cards");
  const isMobile = useIsMobile();
  const inCardDrawer = useContext(CardDrawerContext);
  const inCardDetailOverlay = useContext(CardDetailOverlayContext);
  const [actionsOpen, setActionsOpen] = useState(false);
  const [titleElement, setTitleElement] = useState<HTMLDivElement | null>(null);
  const [scrollElement, setScrollElement] = useState<HTMLDivElement | null>(null);
  const { copyCardShareLink, isCopying: isCopyingShareLink } = useCopyCardShareLink();
  const [attributePicker, setAttributePicker] =
    useState<CardDetailAttributePicker | null>(null);
  const [moveTarget, setMoveTarget] = useState<CardDetailMoveTarget | null>(
    null,
  );
  const [editing, setEditing] = useState(false);
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);
  const [persistedShowOcrRegions, setPersistedShowOcrRegions] = usePersistedFlag(
    CARD_OCR_REGIONS_STORAGE_KEY,
  );
  const [sessionShowOcrRegions, setSessionShowOcrRegions] = useState(false);
  const [hidesReviewOcrRegions, setHidesReviewOcrRegions] = usePersistedFlag(
    REVIEW_OCR_REGIONS_HIDDEN_STORAGE_KEY,
  );
  const showOcrRegions = reviewMode
    ? !hidesReviewOcrRegions
    : startsWithOcrRegionsHidden
      ? sessionShowOcrRegions
      : persistedShowOcrRegions;
  const setShowOcrRegions = (shows: boolean) => {
    if (reviewMode) setHidesReviewOcrRegions(!shows);
    else if (startsWithOcrRegionsHidden) setSessionShowOcrRegions(shows);
    else setPersistedShowOcrRegions(shows);
  };
  const [showTechnicalDetails, handleTechnicalDetailsChange] = usePersistedFlag(
    CARD_TECHNICAL_DETAILS_STORAGE_KEY,
  );
  const ocrRegionsVisible = !isMobile && showOcrRegions;
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerView, setViewerView] = useState<CardImageViewerView>("scan");

  const [candidates, setCandidates] = useState<PlayingCardWithDistance[]>([]);
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const [areMatchesOpen, setAreMatchesOpen] = useState(false);
  const [showsLargeMatchCards, setShowsLargeMatchCards] = usePersistedFlag(
    LARGE_MATCH_CARDS_STORAGE_KEY,
  );
  const prevScanIdRef = useRef<string | undefined>(undefined);
  const prevCardIdRef = useRef<string | undefined>(undefined);
  const prevAlternativeMatchesRef = useRef<PlayingCardWithDistance[] | undefined>(undefined);
  const candidateStripRef = useRef<HTMLDivElement>(null);

  const { addCard } = useScannedCards();
  const {
    correctCard,
    confirmCard,
    markCardReviewed,
    setCardFoilType,
    setCardStamp,
    setCardCondition,
    setCardLanguage,
  } = useCardDetailActions();
  const { priceOf, format, conditionMultipliers, source } = usePriceSource();
  const collection = useCardDetailCollection();
  const alternativeMatches = useCardAlternativeMatches(
    collection?.guid,
    scanId,
    givenAlternativeMatches,
    alternativeMatchCount,
  );
  const canConfirm =
    !!scanId &&
    (lowConfidenceMatch ||
      hasAlternativeMatches({ alternativeMatches, alternativeMatchCount })) &&
    !wasCorrected;
  const isCardActivityEnabled = useFeatureFlag("cardActivity");
  const areYugiohEditionsEnabled = useFeatureFlag("yugiohEditions");
  const showsFinishPrompts = useFeatureFlag("finishChoicePrompts");
  const showsTokenBackPrompts = useFeatureFlag("tokenBackChoices");
  const areRouteReasonsEnabled = useFeatureFlag("routeReasons");
  const isCardPrintingsTableEnabled = useFeatureFlag("cardPrintingsTable");
  const binNumber = binNumberWhileInBin({
    binNumber: scannedBinNumber,
    isBinEmptied,
    storageLocation,
  });
  const routeReasonMessage =
    areRouteReasonsEnabled && routeReason && binNumber != null
      ? scanRouteReasonMessage(routeReason, binNumber)
      : null;
  const { requestCardCorrection, cardCorrectionConfirmationDialog } =
    useCardCorrectionConfirmation();
  const [activityScanId, setActivityScanId] = useState<string | null>(null);
  const canShowActivity = !!scanId && !reviewMode && isCardActivityEnabled;
  const isShowingActivity = canShowActivity && activityScanId === scanId;
  const toggleActivity = () =>
    setActivityScanId(isShowingActivity ? null : (scanId ?? null));
  const activityToggle = canShowActivity && (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            size="icon"
            variant={isShowingActivity ? "selected" : "ghost"}
            className="shrink-0"
            onClick={toggleActivity}
            aria-pressed={isShowingActivity}
            aria-label={t("cardActivity.show")}
          >
            <IconHistory />
          </Button>
        }
      />
      <TooltipContent>{t("cardActivity.show")}</TooltipContent>
    </Tooltip>
  );
  const { selectedSet: activePreset, gameKey: activePresetGameKey } =
    useBinConfigs();
  const canTestSort =
    !!scanId &&
    !!currentCard &&
    !!activePreset &&
    !!collection?.game?.key &&
    collection.game.key === activePresetGameKey;
  const moveActions = useCardDetailMoveActions({
    scanId,
    collectionGuid: collection?.guid,
    canEdit: !extraActions,
    onMovedToCollection: onClose,
  });
  const foilOptions = useFoilOptions();
  const { data: scanOrigin } = useQuery({
    ...cardScanOriginQueryOptions(collection?.guid, scanId ?? ""),
    enabled: !!collection?.guid && !!scanId,
  });
  const listedOnMarketplaces = cardMarketplaceListings(marketplaceListings);
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const {
    data: drawerStorageLocation,
    isPending: isDrawerStorageLocationPending,
  } = useQuery({
    ...cardStorageLocationQueryOptions(collection?.guid, scanId),
    enabled: inCardDrawer && !!collection?.guid && !!scanId,
  });
  const hasScanOrigin =
    !!scanId &&
    !!scanOrigin &&
    (!!scanOrigin.scannedAt || !!scanOrigin.scannedBy || !!scanOrigin.device);
  const { cardPricing, saveCardAcquisitionCost } = useCardPricing(scanId);
  const scanDraft = useScanDraft({
    scanId,
    savedFoilType: foilType ?? (isFoil ? t("foil") : null),
    savedStamp: stamp ?? null,
    savedCondition: toCardCondition(condition),
    savedCardmarketCondition: cardmarketCondition ?? null,
    savedLanguage: scanLanguage({ language, card: currentCard ?? {} }),
    savedAcquisitionCost: cardPricing
      ? cardPricing.isInOpenIntake
        ? cardPricing.intakeOffer
        : cardPricing.cost
      : null,
    setCardFoilType,
    setCardStamp,
    setCardCondition,
    setCardLanguage,
    setCardAcquisitionCost: saveCardAcquisitionCost,
  });
  const currentFoilType = scanDraft.foilType;
  const currentStamp = scanDraft.stamp;
  const currentCondition = scanDraft.condition;
  const conditionGrades = useConditionGrades();
  const currentConditionGrade = conditionGrades.gradeOf({
    condition: currentCondition,
    cardmarketCondition: scanDraft.cardmarketCondition,
  });
  const currentConditionLabel = conditionGrades.labelOfGrade(currentConditionGrade);
  const chooseConditionGrade = (grade: string) => {
    const fields = conditionGrades.fieldsOfGrade(grade);
    if (fields) scanDraft.setConditionFields(fields);
  };
  const currentLanguage = scanDraft.language;
  const languageOptions: string[] = isCardLanguage(currentLanguage)
    ? [...CARD_LANGUAGES]
    : [currentLanguage, ...CARD_LANGUAGES];
  const { chooseLanguage, unavailableLanguage } = useLanguagePrintingCheck({
    collectionGuid: collection?.guid,
    scanId,
    onLanguageAvailable: scanDraft.setLanguage,
  });
  const languageUnavailableMessage = (language: string) =>
    t("cardDetailPanel.languagePrintingUnavailable", {
      language: LANGUAGE_LABELS[language] ?? language,
    });
  const draftIsFoil = currentFoilType != null;
  const { runAfterCommit } = scanDraft;

  useEffect(() => {
    if (!currentCard) return;
    if (scanId !== prevScanIdRef.current) {
      prevScanIdRef.current = scanId;
      const ids = new Set<string>();
      const all: PlayingCardWithDistance[] = [];
      for (const c of [currentCard, ...(alternativeMatches ?? [])]) {
        if (!ids.has(c.id)) {
          ids.add(c.id);
          all.push(c);
        }
      }
      setCandidates(all);
      setSelectedId(currentCard.id);
      setAreMatchesOpen(!isMobile && !isReviewed && !wasCorrected);
      setEditing(false);
    } else if (alternativeMatches !== prevAlternativeMatchesRef.current) {
      setCandidates((prev) => {
        const ids = new Set(prev.map((c) => c.id));
        const added = (alternativeMatches ?? []).filter((c) => !ids.has(c.id));
        return added.length > 0 ? [...prev, ...added] : prev;
      });
    } else if (currentCard.id !== prevCardIdRef.current) {
      setCandidates((prev) =>
        prev.some((c) => c.id === currentCard.id)
          ? prev
          : [...prev, currentCard],
      );
      setSelectedId(currentCard.id);
    }
    prevCardIdRef.current = currentCard.id;
    prevAlternativeMatchesRef.current = alternativeMatches;
  }, [
    scanId,
    currentCard,
    alternativeMatches,
    isReviewed,
    wasCorrected,
    isMobile,
  ]);

  const { data: capturedImageUrl, isLoading: isCapturedImageLoading } =
    useScanImage(collection?.guid, scanId);
  const { data: capturedBackImageUrl } = useScanBackImage(
    collection?.guid,
    scanId,
  );
  const [backSideScanId, setBackSideScanId] = useState<string | null>(null);
  const showsCapturedBackSide =
    !!capturedBackImageUrl && backSideScanId === scanId;
  const shownCapturedImageUrl = showsCapturedBackSide
    ? capturedBackImageUrl
    : capturedImageUrl;
  const shownOcrRegionsVisible = ocrRegionsVisible && !showsCapturedBackSide;
  const capturedImageSide: ScanImageSide = showsCapturedBackSide
    ? "back"
    : "front";
  const collectionGuid = collection?.guid;
  const capturedImageDownload =
    collectionGuid && scanId && shownCapturedImageUrl
      ? {
          loadImage: () =>
            loadCollectionScanImageDownload(
              collectionGuid,
              scanId,
              capturedImageSide,
            ),
          fileName: scanImageDownloadFileName(
            currentCard?.name,
            capturedImageSide,
          ),
        }
      : undefined;
  const toggleCapturedSideLabel = showsCapturedBackSide
    ? t("cardDetailPanel.showFrontSide")
    : t("cardDetailPanel.showBackSide");
  const showCapturedImageSlot =
    !!scanId && (isCapturedImageLoading || !!capturedImageUrl);
  const { data: scanDiagnostics } = useQuery({
    ...cardDiagnosticsQueryOptions(collection?.guid, scanId),
    enabled:
      !!collection?.guid && !!scanId && !!capturedImageUrl && ocrRegionsVisible,
  });
  const gameOcrRegions =
    OCR_REGIONS_BY_GAME_KEY[collection?.game?.key ?? ""] ?? [];
  const fixedOcrRegions = padFixedOcrRegions(gameOcrRegions);
  const readOcrRegions = scanDiagnostics?.ocr?.regions?.length
    ? toOcrOverlayRegions(scanDiagnostics.ocr.regions, gameOcrRegions)
    : fixedOcrRegions;

  const stopEditing = useCallback(() => setEditing(false), []);

  const correctionSearchRef = useRef<HTMLDivElement>(null);
  const focusCorrectionSearch = () => {
    const input = correctionSearchRef.current?.querySelector("input");
    if (!input) return;
    input.scrollIntoView({ block: "center" });
    input.focus({ preventScroll: true });
    input.select();
  };
  const leaveCorrectionSearch = () => {
    const active = document.activeElement;
    if (
      active instanceof HTMLElement &&
      correctionSearchRef.current?.contains(active)
    ) {
      active.blur();
    }
  };

  const goToNextInReview = useCallback(() => {
    if (hasNext) onNext?.();
    else onReviewComplete?.();
  }, [hasNext, onNext, onReviewComplete]);

  const applySelectedCorrection = useCallback(
    (
      correctedScanId: string,
      card: PlayingCard,
      { stay }: CardCorrectionOptions,
    ) => {
      correctCard(correctedScanId, card);
      if (reviewMode) onReviewed?.(correctedScanId);
      if (reviewMode && !stay) {
        runAfterCommit(goToNextInReview);
        return;
      }
      setCandidates((prev) =>
        prev.some((c) => c.id === card.id)
          ? prev
          : [...prev, { ...card, distance: 0, confidence: 1 }],
      );
      setSelectedId(card.id);
      stopEditing();
    },
    [
      correctCard,
      stopEditing,
      reviewMode,
      onReviewed,
      goToNextInReview,
      runAfterCommit,
    ],
  );

  const handleSelect = useCallback(
    (card: PlayingCard, options: CardCorrectionOptions = { stay: false }) => {
      if (!scanId) {
        addCard({ ...card, distance: 0, confidence: 1 });
        onClose();
        return;
      }
      requestCardCorrection(currentCard, card, () =>
        applySelectedCorrection(scanId, card, options),
      );
    },
    [
      scanId,
      addCard,
      onClose,
      currentCard,
      requestCardCorrection,
      applySelectedCorrection,
    ],
  );

  const handleSelectCandidate = useCallback(
    (card: PlayingCardWithDistance) => {
      requestCardCorrection(currentCard, card, () => {
        setSelectedId(card.id);
        setAreMatchesOpen(false);
        if (scanId) correctCard(scanId, card);
      });
    },
    [scanId, correctCard, currentCard, requestCardCorrection],
  );

  const selectedCard =
    candidates.find((c) => c.id === selectedId) ?? currentCard;
  const printingMarks = printingMarkRegionsFor(
    collection?.game?.key,
    selectedCard,
  );
  const hasMultipleCandidates = candidates.length > 1;
  const printingsGame: CatalogGame | null =
    isCardPrintingsTableEnabled &&
    !reviewMode &&
    !editing &&
    scanId &&
    selectedCard &&
    collection?.game
      ? {
          gameKey: collection.game.key,
          gameName: collection.game.name,
          lang: selectedCard.lang ?? collection.lang,
          collectionGuid: collection.guid,
        }
      : null;
  const isViewing = !!currentCard && !editing;
  const swipesBetweenCards = isMobile && !reviewMode;
  const cardSwipeHandlers = useCardSwipeNavigation({
    isEnabled: swipesBetweenCards && isViewing && !scanDraft.isDirty,
    onPrevious: hasPrev ? onPrev : undefined,
    onNext: hasNext ? onNext : undefined,
  });

  const startEditing = () => setEditing(true);
  const openCorrection = reviewMode ? focusCorrectionSearch : startEditing;

  const foilTriggerRef = useRef<HTMLButtonElement>(null);
  const conditionTriggerRef = useRef<HTMLButtonElement>(null);
  const languageTriggerRef = useRef<HTMLButtonElement>(null);
  const foilSelectId = useId();
  const stampSelectId = useId();
  const conditionSelectId = useId();
  const languageSelectId = useId();
  const languageErrorId = useId();
  const conditionPrice = selectedCard
    ? priceOf(
        selectedCard,
        { isFoil: draftIsFoil, foilType: currentFoilType, stamp: currentStamp },
        currentCondition,
      )
    : null;
  const isTcgplayerConditionPrice =
    source === "tcgplayer" &&
    !!selectedCard &&
    tcgplayerConditionPriceFor(
      selectedCard,
      { isFoil: draftIsFoil, foilType: currentFoilType, stamp: currentStamp },
      currentCondition,
    ) != null;
  const cardFoilOptions = cardFoilTypeOptions(
    foilOptions,
    selectedCard,
    currentFoilType,
  );
  const cardStampOptions = cardStampOptionsFor(
    selectedCard,
    currentStamp,
    areYugiohEditionsEnabled,
    showsTokenBackPrompts,
  );
  const [isChoosingOtherSide, setIsChoosingOtherSide] = useState(false);
  const choosesOtherSide = showsTokenBackPrompts && !!selectedCard?.tokenBacks?.length;
  const stampLabelKeys = cardStampLabelKeys(selectedCard);
  const stampLabel = t(stampLabelKeys.label);
  const stampNoneLabel = t(stampLabelKeys.none);
  const conditionHandler = (value: CardCondition) =>
    isViewing && scanId ? () => scanDraft.setCondition(value) : undefined;

  const toggleFoil = () => {
    if (!scanId) return;
    scanDraft.setFoilType(currentFoilType ? null : cardFoilOptions[0]);
  };

  const acceptMatchInReview = (chosenCard: PlayingCard | undefined) => {
    if (
      scanId &&
      chosenCard &&
      currentCard &&
      chosenCard.id !== currentCard.id
    ) {
      handleSelect(chosenCard);
      return;
    }
    if (scanId) {
      if (canConfirm) confirmCard(scanId);
      else markCardReviewed(scanId);
      onReviewed?.(scanId);
    }
    runAfterCommit(goToNextInReview);
  };

  const acceptInReview = () => acceptMatchInReview(selectedCard);

  const chooseTokenBack = (tokenBack: string) => {
    if (!scanId) return;
    setCardStamp(scanId, tokenBack);
    if (!reviewMode) return;
    onReviewed?.(scanId);
    runAfterCommit(goToNextInReview);
  };

  const chooseNoTokenBack = () => {
    if (reviewMode) acceptMatchInReview(currentCard);
    else if (scanId) markCardReviewed(scanId);
  };

  const markMatchCorrect = () => {
    if (!scanId) return;
    setAreMatchesOpen(false);
    confirmCard(scanId);
  };
  const canMarkMatchCorrect = canConfirm && !reviewMode;

  const highlightCandidate = (offset: number) => {
    const selectedIndex = candidates.findIndex((c) => c.id === selectedId);
    const highlighted =
      candidates[
        (selectedIndex + offset + candidates.length) % candidates.length
      ];
    if (!highlighted) return;
    setSelectedId(highlighted.id);
    setAreMatchesOpen(true);
    requestAnimationFrame(() =>
      candidateStripRef.current
        ?.querySelector('[aria-pressed="true"]')
        ?.scrollIntoView({ block: "nearest", inline: "nearest" }),
    );
  };
  const canCycleScanAttributes = reviewMode && isViewing && !!scanId;
  const canHighlightCandidates =
    reviewMode && isViewing && hasMultipleCandidates;

  const requestRemove =
    onRemoveShortcut ??
    (onRemove ? () => setConfirmRemoveOpen(true) : undefined);

  useHotkeys(
    {
      cardPrevious: isViewing && hasPrev ? onPrev : undefined,
      cardNext: isViewing && hasNext ? onNext : undefined,
      cardCorrect: isViewing ? openCorrection : undefined,
      cardMarkCorrect:
        isViewing && canMarkMatchCorrect ? markMatchCorrect : undefined,
      cardToggleFoil:
        !reviewMode && isViewing && scanId ? toggleFoil : undefined,
      reviewCycleFoil: canCycleScanAttributes
        ? () =>
            scanDraft.setFoilType(
              nextCycledOption([null, ...cardFoilOptions], currentFoilType),
            )
        : undefined,
      reviewCycleCondition: canCycleScanAttributes
        ? () =>
            chooseConditionGrade(
              nextCycledOption(
                conditionGrades.choices.map((choice) => choice.value),
                currentConditionGrade,
              ),
            )
        : undefined,
      reviewCycleLanguage: canCycleScanAttributes
        ? () =>
            void chooseLanguage(
              nextCycledOption(
                languageOptions,
                unavailableLanguage ?? currentLanguage,
              ),
            )
        : undefined,
      cardConditionNM: conditionHandler("NM"),
      cardConditionLP: conditionHandler("LP"),
      cardConditionMP: conditionHandler("MP"),
      cardConditionHP: conditionHandler("HP"),
      cardConditionDMG: conditionHandler("DMG"),
      cardClose: editing ? stopEditing : onClose,
      reviewAccept: reviewMode && isViewing ? acceptInReview : undefined,
      reviewPreviousMatch: canHighlightCandidates
        ? () => highlightCandidate(-1)
        : undefined,
      reviewNextMatch: canHighlightCandidates
        ? () => highlightCandidate(1)
        : undefined,
      cardRemove: isViewing ? requestRemove : undefined,
    },
    true,
    HOTKEY_PRIORITY_OVERRIDE,
  );

  const capturedImage = shownCapturedImageUrl ? (
    <ScanPhoto
      src={shownCapturedImageUrl}
      alt={
        showsCapturedBackSide
          ? t("cardDetailPanel.capturedBackSideAlt")
          : t("cardPicker.scannedAlt")
      }
    />
  ) : (
    <Skeleton className="h-full w-full rounded-none" />
  );

  const imageWidthClass = reviewMode ? "w-full" : CARD_DETAIL_IMAGE_WIDTH_CLASS;

  const cardImages = (
    <>
      {showCapturedImageSlot && (
        <figure className="flex min-w-0 flex-col gap-1.5">
          <div
            className={cn(
              "flex items-center justify-between gap-1.5",
              imageWidthClass,
            )}
          >
            <figcaption className="text-xs text-foreground/70">
              {showsCapturedBackSide
                ? t("cardDetailPanel.capturedBackSide")
                : t("cardDetailPanel.capturedScan")}
            </figcaption>
            <div className="flex items-center gap-1.5">
              {capturedImageDownload && (
                <DownloadScanImageButton {...capturedImageDownload} />
              )}
              {capturedBackImageUrl && (
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={toggleCapturedSideLabel}
                        aria-pressed={showsCapturedBackSide}
                        onClick={() =>
                          setBackSideScanId(
                            showsCapturedBackSide ? null : (scanId ?? null),
                          )
                        }
                      >
                        <IconSwitchHorizontal />
                      </Button>
                    }
                  />
                  <TooltipContent>{toggleCapturedSideLabel}</TooltipContent>
                </Tooltip>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setViewerView("scan");
              setViewerOpen(true);
            }}
            disabled={!shownCapturedImageUrl}
            aria-label={`${t(showsCapturedBackSide ? "cardDetailPanel.capturedBackSideAlt" : "cardPicker.scannedAlt")}: ${t("cardDetailPanel.enlargeImage")}`}
            title={t("cardDetailPanel.enlargeImage")}
            className={cn(
              "relative aspect-[2.5/3.5] rounded-lg overflow-hidden border cursor-zoom-in disabled:cursor-default hover:border-primary/60 transition-colors",
              imageWidthClass,
            )}
          >
            {capturedImage}
            {shownOcrRegionsVisible && capturedImageUrl && (
              <OcrRegionOverlay
                regions={readOcrRegions}
                printingMarks={printingMarks}
              />
            )}
          </button>
          {shownOcrRegionsVisible && capturedImageUrl && (
            <OcrRegionCrops
              src={capturedImageUrl}
              regions={readOcrRegions}
              printingMarks={printingMarks}
              className={cn(imageWidthClass, "mt-1.5")}
            />
          )}
        </figure>
      )}
      <CardDetailArt
        card={selectedCard}
        widthClass={imageWidthClass}
        onEnlarge={() => {
          setViewerView("reference");
          setViewerOpen(true);
        }}
        caption={
          showCapturedImageSlot ? t("cardDetailPanel.matchedCard") : undefined
        }
        footer={
          ocrRegionsVisible &&
          selectedCard?.image?.normal && (
            <OcrRegionCrops
              regions={fixedOcrRegions}
              printingMarks={printingMarks}
              src={selectedCard.image.normal}
              className={cn(imageWidthClass, "mt-1.5")}
            />
          )
        }
      >
        {ocrRegionsVisible && selectedCard?.image?.normal && (
          <OcrRegionOverlay
            regions={fixedOcrRegions}
            printingMarks={printingMarks}
          />
        )}
      </CardDetailArt>
    </>
  );

  const viewOptionsMenu = (!!capturedImageUrl || (!!scanId && !reviewMode)) && (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" className="shrink-0">
            <IconAdjustmentsHorizontal />
            {t("cardDetailPanel.viewOptions")}
          </Button>
        }
      />
      <DropdownMenuContent align="end">
        {capturedImageUrl && (
          <DropdownMenuCheckboxItem
            checked={showOcrRegions}
            onCheckedChange={setShowOcrRegions}
          >
            {t("cardDetailPanel.showOcrRegions")}
          </DropdownMenuCheckboxItem>
        )}
        {scanId && !reviewMode && (
          <DropdownMenuCheckboxItem
            checked={showTechnicalDetails}
            onCheckedChange={handleTechnicalDetailsChange}
          >
            {t("technicalDetails.toggle")}
          </DropdownMenuCheckboxItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const similarMatches = hasMultipleCandidates && (
    <Accordion
      value={areMatchesOpen ? [SIMILAR_MATCHES_ACCORDION_VALUE] : []}
      onValueChange={(value) =>
        setAreMatchesOpen(value.includes(SIMILAR_MATCHES_ACCORDION_VALUE))
      }
    >
      <AccordionItem
        value={SIMILAR_MATCHES_ACCORDION_VALUE}
        className="rounded-card border-b-0 bg-foreground/6 px-3 py-2 md:px-2.5 md:py-1.5"
      >
        <AccordionTrigger className="py-1 text-sm font-medium">
          <span className="flex items-center gap-1.5">
            {t("cardDetailPanel.similarMatches")}
            <Badge variant="outline">{candidates.length}</Badge>
          </span>
        </AccordionTrigger>
        <AccordionContent className="gap-2 pb-0">
          <div className="flex items-start gap-2">
            <p className="flex-1 text-sm text-foreground/70">
              {t("cardDetailPanel.similarMatchesHint")}
            </p>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t("cardDetailPanel.largerMatchCards")}
              aria-pressed={showsLargeMatchCards}
              onClick={() => setShowsLargeMatchCards(!showsLargeMatchCards)}
            >
              {showsLargeMatchCards ? <IconZoomOut /> : <IconZoomIn />}
            </Button>
          </div>
          {reviewMode && !isMobile && (
            <p className="flex items-center gap-1 text-xs text-foreground/70">
              <HotkeyHint id="reviewPreviousMatch" />
              <HotkeyHint id="reviewNextMatch" />
              {t("review.pickMatch")}
            </p>
          )}
          <div
            ref={candidateStripRef}
            className="flex gap-2 overflow-x-auto p-1"
          >
            {candidates.map((c) => (
              <CardSearchResultTile
                key={c.id}
                card={c}
                condition={currentCondition}
                isSelected={c.id === selectedId}
                selectedLabel={t("cardDetailPanel.currentMatch")}
                isCompact={!showsLargeMatchCards}
                onClick={() =>
                  reviewMode ? acceptMatchInReview(c) : handleSelectCandidate(c)
                }
                className={cn(
                  "shrink-0 bg-card",
                  showsLargeMatchCards
                    ? LARGE_MATCH_CARD_WIDTH_CLASS
                    : SMALL_MATCH_CARD_WIDTH_CLASS,
                )}
              />
            ))}
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );

  const correctionSection = reviewMode && scanId && currentCard && (
    <DetailSection title={t("cardPicker.correctCard")}>
      <div ref={correctionSearchRef} className="flex flex-col gap-2">
        <CardCorrectionSearch
          key={`${scanId}:${currentCard.id}`}
          inline
          initialQuery={currentCard.name}
          collectionGuid={collection?.guid}
          onSelect={handleSelect}
          onCancel={leaveCorrectionSearch}
        />
        {!isMobile && (
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-foreground/70">
            <span className="inline-flex items-center gap-1">
              <HotkeyHint id="cardCorrect" />
              {t("review.jumpToSearch")}
            </span>
            <span className="inline-flex items-center gap-1">
              <Kbd>{t("review.keys.enter")}</Kbd>
              {hasNext ? t("review.correctNext") : t("review.correctFinish")}
            </span>
            <span className="inline-flex items-center gap-1">
              <Kbd>{t("review.keys.shiftEnter")}</Kbd>
              {t("review.correctStay")}
            </span>
          </p>
        )}
      </div>
    </DetailSection>
  );

  const conditionPriceHint =
    conditionPrice != null && currentCondition !== DEFAULT_CARD_CONDITION
      ? isTcgplayerConditionPrice
        ? t("condition.marketPriceHint", {
            price: format(conditionPrice),
            condition: currentCondition,
          })
        : t("condition.priceHint", {
            price: format(conditionPrice),
            percent: conditionMultipliers[currentCondition],
          })
      : null;

  const scanAttributeControls = (
    <div className="flex flex-wrap gap-6 items-start max-md:grid max-md:grid-cols-2 max-md:gap-2">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={foilSelectId}>
          {t("foil")}
          {reviewMode && !isMobile && <HotkeyHint id="reviewCycleFoil" />}
        </Label>
        <Select
          value={currentFoilType ?? "none"}
          onValueChange={(value) => {
            if (scanId) {
              scanDraft.setFoilType(value === "none" ? null : value);
            }
          }}
          disabled={!scanId}
          onOpenChangeComplete={(open) => {
            if (!open) foilTriggerRef.current?.blur();
          }}
        >
          <SelectTrigger
            id={foilSelectId}
            ref={foilTriggerRef}
            className="w-40 max-md:w-full"
          >
            <SelectValue placeholder={t("foilNone")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">{t("foilNone")}</SelectItem>
            {cardFoilOptions.map((type) => (
              <SelectItem key={type} value={type}>
                {type}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {cardStampOptions.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={stampSelectId}>{stampLabel}</Label>
          {choosesOtherSide ? (
            <OtherSideField
              id={stampSelectId}
              card={selectedCard}
              selectedSide={currentStamp}
              disabled={!scanId}
              className="w-56 max-md:w-full"
              onChange={(side) => {
                if (scanId) scanDraft.setStamp(side);
              }}
            />
          ) : (
          <Select
            value={currentStamp ?? "none"}
            onValueChange={(value) => {
              if (scanId) {
                scanDraft.setStamp(value === "none" ? null : value);
              }
            }}
            disabled={!scanId}
          >
            <SelectTrigger id={stampSelectId} className="w-40 max-md:w-full">
              <SelectValue placeholder={stampNoneLabel} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">{stampNoneLabel}</SelectItem>
              {cardStampOptions.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          )}
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={conditionSelectId}>
          {t("condition.label")}
          {reviewMode && !isMobile && <HotkeyHint id="reviewCycleCondition" />}
        </Label>
        <Select
          value={currentConditionGrade}
          onValueChange={(value) => {
            if (scanId && value) chooseConditionGrade(value);
          }}
          disabled={!scanId}
          onOpenChangeComplete={(open) => {
            if (!open) conditionTriggerRef.current?.blur();
          }}
        >
          <SelectTrigger
            id={conditionSelectId}
            ref={conditionTriggerRef}
            className="w-40 max-md:w-full"
          >
            <SelectValue>{currentConditionLabel}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {conditionGrades.choices.map((choice) => (
              <SelectItem key={choice.value} value={choice.value}>
                {choice.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {conditionPriceHint && (
          <p className="text-2xs text-foreground/70">{conditionPriceHint}</p>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={languageSelectId}>
          {t("language")}
          {reviewMode && !isMobile && <HotkeyHint id="reviewCycleLanguage" />}
        </Label>
        <Select
          value={currentLanguage}
          onValueChange={(value) => {
            if (scanId && value) void chooseLanguage(value);
          }}
          disabled={!scanId}
          onOpenChangeComplete={(open) => {
            if (!open) languageTriggerRef.current?.blur();
          }}
        >
          <SelectTrigger
            id={languageSelectId}
            ref={languageTriggerRef}
            className="w-40 max-md:w-full"
            aria-invalid={unavailableLanguage != null}
            aria-describedby={unavailableLanguage ? languageErrorId : undefined}
          >
            <SelectValue>
              {LANGUAGE_LABELS[currentLanguage] ?? currentLanguage}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {languageOptions.map((option) => (
              <SelectItem key={option} value={option}>
                {LANGUAGE_LABELS[option] ?? option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {unavailableLanguage && (
          <FieldError id={languageErrorId} className="w-40 max-md:w-full">
            {languageUnavailableMessage(unavailableLanguage)}
          </FieldError>
        )}
      </div>
    </div>
  );

  const cardName =
    selectedCard?.name ?? t("cardDetailPanel.cardDetailsFallback");
  const isTitleScrolledPast = useScrolledPast(titleElement, scrollElement);
  const referenceImageUrl =
    selectedCard?.image?.normal || selectedCard?.image?.small || null;
  const headerPrice = editing ? null : conditionPrice;
  const typeLine = selectedCard?.typeLine ?? "";
  const drawerStatuses: CardDetailStatus[] = scanId
    ? [
        ...(canConfirm && !isReviewed
          ? [
              {
                key: "needsReview",
                icon: <IconAlertTriangle aria-hidden="true" />,
                label: t("cardDetailPanel.needsReview"),
                tone: "warning" as const,
              },
            ]
          : []),
        ...(wasCorrected
          ? [
              {
                key: "corrected",
                icon: <IconPencil aria-hidden="true" />,
                label: t("cardTags.names.corrected"),
                tone: "secondary" as const,
              },
            ]
          : []),
        ...(canListOnMarketplaces && isReadyToList
          ? [
              {
                key: "readyToList",
                icon: <IconTag aria-hidden="true" />,
                label: t("cardTags.names.readyToList"),
                tone: "info" as const,
              },
            ]
          : []),
        ...listedOnMarketplaces.map(({ marketplace }) => ({
          key: `listed:${marketplace.key}`,
          icon: <IconTag aria-hidden="true" />,
          label: t("marketplaceListing.listed", { marketplace: marketplace.name }),
          tone: "success" as const,
        })),
      ]
    : [];
  const drawerLocation = drawerStorageLocation
    ? {
        icon: <IconBox aria-hidden="true" />,
        label: t("scannedCardItem.storage", {
          name: drawerStorageLocation.name,
          position: formatStorageSlot(
            drawerStorageLocation.position,
            drawerStorageLocation.batchSize,
          ),
        }),
      }
    : binNumber != null
      ? {
          icon: <IconStack2 aria-hidden="true" />,
          label: t("scannedCardItem.bin", { number: binNumber }),
        }
      : null;
  const drawerActions = inCardDrawer && currentCard && !editing && (
    <div className="-mt-1 -mr-2 flex shrink-0 items-center">
      {activityToggle}
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0"
        aria-label={t("cardDetailPanel.actions")}
        onClick={() => setActionsOpen(true)}
      >
        <IconDots />
      </Button>
    </div>
  );
  const usesFocusedSectionOrder = !isMobile && !reviewMode;
  const usesAttributeBadgeMenus = usesFocusedSectionOrder && !!scanId;
  const attributeBadgeMenus = usesAttributeBadgeMenus && (
    <>
      <CardAttributeBadgeMenu
        label={t("foil")}
        value={currentFoilType ?? "none"}
        options={[
          { value: "none", label: t("foilNone") },
          ...cardFoilOptions.map((type) => ({ value: type, label: type })),
        ]}
        onChange={(value) => scanDraft.setFoilType(value === "none" ? null : value)}
        icon={currentFoilType ? <IconSparkles data-icon="inline-start" aria-hidden /> : undefined}
        className={currentFoilType ? FOIL_BADGE_CLASS : undefined}
      />
      {cardStampOptions.length > 0 && choosesOtherSide && (
        <OtherSideField
          card={selectedCard}
          selectedSide={currentStamp}
          onChange={(side) => scanDraft.setStamp(side)}
        />
      )}
      {cardStampOptions.length > 0 && !choosesOtherSide && (
        <CardAttributeBadgeMenu
          label={stampLabel}
          value={currentStamp ?? "none"}
          options={[
            { value: "none", label: stampNoneLabel },
            ...cardStampOptions.map((option) => ({ value: option, label: option })),
          ]}
          onChange={(value) => scanDraft.setStamp(value === "none" ? null : value)}
        />
      )}
      <CardAttributeBadgeMenu
        label={t("condition.label")}
        value={currentConditionGrade}
        options={conditionGrades.choices.map((choice) => ({
          value: choice.value,
          label: choice.label,
        }))}
        onChange={chooseConditionGrade}
      />
      <CardAttributeBadgeMenu
        label={t("language")}
        value={currentLanguage}
        options={languageOptions.map((option) => ({
          value: option,
          label: LANGUAGE_LABELS[option] ?? option,
        }))}
        onChange={(value) => void chooseLanguage(value)}
      />
    </>
  );
  const attributeBadgeNotes = usesAttributeBadgeMenus &&
    (conditionPriceHint || unavailableLanguage) && (
      <div className="flex flex-col gap-0.5">
        {conditionPriceHint && (
          <p className="text-xs text-foreground/70">{conditionPriceHint}</p>
        )}
        {unavailableLanguage && (
          <FieldError>{languageUnavailableMessage(unavailableLanguage)}</FieldError>
        )}
      </div>
    );
  const cardPricingBlock = scanId && cardPricing?.scanId === scanId && (
    <CardPricingBlock
      pricing={cardPricing}
      cost={scanDraft.acquisitionCost}
      costError={scanDraft.acquisitionCostError}
      onCostChange={scanDraft.setAcquisitionCost}
    />
  );
  const moveButtons = !inCardDrawer &&
    !editing &&
    scanId &&
    (moveActions.canMoveToLocation || moveActions.canMoveToCollection) && (
      <div className="flex flex-wrap gap-1.5">
        {moveActions.canMoveToLocation && (
          <Button
            variant="outline"
            disabled={moveActions.isMoving}
            onClick={() => setMoveTarget("location")}
          >
            <IconBox />
            {t("cardDetailPanel.moveToLocation")}
          </Button>
        )}
        {moveActions.canMoveToCollection && (
          <Button
            variant="outline"
            disabled={moveActions.isMoving}
            onClick={() => setMoveTarget("collection")}
          >
            <IconFolders />
            {t("cardDetailPanel.moveToCollection")}
          </Button>
        )}
      </div>
    );
  const scanOriginBlock = scanOrigin && hasScanOrigin && (
    <CardScanOriginList origin={scanOrigin} />
  );
  const marketplaceListingsBlock = listedOnMarketplaces.length > 0 && (
    <>
      <dl className="flex flex-col gap-1.5 text-sm">
        {listedOnMarketplaces.map(({ marketplace, listedAt }) => (
          <div key={marketplace.key} className="flex items-center gap-2">
            <dt className="flex items-center gap-2 text-foreground/70">
              <IconTag aria-hidden className="size-4 shrink-0" />
              {t("marketplaceListing.listed", { marketplace: marketplace.name })}
            </dt>
            <dd className="min-w-0 truncate font-medium">
              <time dateTime={listedAt}>{formatDateTime(listedAt)}</time>
            </dd>
          </div>
        ))}
      </dl>
      {currentCard &&
        listedOnMarketplaces.some(({ marketplace }) =>
          marketplaceSellerListingUrl(marketplace.key, currentCard),
        ) && (
          <div className="flex flex-wrap gap-1.5">
            {listedOnMarketplaces.map(({ marketplace }) => {
              const listingUrl = marketplaceSellerListingUrl(marketplace.key, currentCard);
              return listingUrl ? (
                <Button
                  key={marketplace.key}
                  variant="outline"
                  nativeButton={false}
                  role="link"
                  render={<a href={listingUrl} target="_blank" rel="noreferrer" />}
                >
                  <IconExternalLink />
                  {t("marketplaceListing.openListing", { marketplace: marketplace.name })}
                </Button>
              ) : null;
            })}
          </div>
        )}
    </>
  );
  const binLocationBlock = binNumber != null && (
    <div className="flex flex-col gap-1.5">
      <Label>{t("cardDetailPanel.binLocation")}</Label>
      <div className="w-48 rounded-lg bg-foreground/6">
        <BinLocationDiagram binNumber={binNumber} inverted={false} />
      </div>
      {routeReasonMessage && (
        <p className="text-sm text-foreground/70">
          {t(`routeReason.${routeReasonMessage.key}`, routeReasonMessage.values)}
        </p>
      )}
    </div>
  );
  const mobileAttributeChips = inCardDrawer &&
    scanId &&
    currentCard &&
    !editing &&
    !isShowingActivity && (
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap gap-2">
          <CardAttributeChip
            label={currentConditionLabel}
            accessibleName={`${t("condition.label")}: ${currentConditionLabel}`}
            onClick={() => setAttributePicker("condition")}
          />
          <CardAttributeChip
            label={currentFoilType ?? t("foilNone")}
            accessibleName={`${t("cardDetailPanel.finish")}: ${currentFoilType ?? t("foilNone")}`}
            icon={currentFoilType ? <IconSparkles aria-hidden="true" /> : undefined}
            className={currentFoilType ? FOIL_BADGE_CLASS : undefined}
            onClick={() => setAttributePicker("foil")}
          />
          <CardAttributeChip
            label={LANGUAGE_LABELS[currentLanguage] ?? currentLanguage}
            accessibleName={`${t("language")}: ${LANGUAGE_LABELS[currentLanguage] ?? currentLanguage}`}
            onClick={() => setAttributePicker("language")}
          />
          {cardStampOptions.length > 0 && (
            <CardAttributeChip
              label={currentStamp ?? stampNoneLabel}
              accessibleName={`${stampLabel}: ${currentStamp ?? stampNoneLabel}`}
              onClick={() => (choosesOtherSide ? setIsChoosingOtherSide(true) : setAttributePicker("stamp"))}
            />
          )}
          <CardTagsMenu
            scanId={scanId}
            marketplaceListings={marketplaceListings}
            isReadyToList={isReadyToList}
            isReviewed={isReviewed}
            isAutoReviewed={isAutoReviewed}
            wasCorrected={wasCorrected}
            showsAsChip
          />
          {copyCount != null && copyCount > 1 && (
            <CardAttributeChip
              label={t("cardDetailPanel.copyOf", {
                index: (copyIndex ?? 0) + 1,
                count: copyCount,
              })}
            />
          )}
        </div>
        {unavailableLanguage && (
          <FieldError>{languageUnavailableMessage(unavailableLanguage)}</FieldError>
        )}
      </div>
    );
  const mobileLocationSection = inCardDrawer &&
    scanId &&
    !isDrawerStorageLocationPending &&
    (drawerStorageLocation ||
      binNumber != null ||
      moveActions.canMoveToLocation) && (
      <DetailSection title={t("cardDetailPanel.location")}>
        <div className="flex flex-col gap-4">
          <div className={MOBILE_LIST_CLASS}>
            <CardStorageLocationRow
              scanId={scanId}
              collectionGuid={collection?.guid}
              canEdit={!extraActions}
              binNumber={binNumber}
              onMoveToLocation={
                moveActions.canMoveToLocation
                  ? () => setMoveTarget("location")
                  : undefined
              }
            />
            {!drawerStorageLocation && moveActions.canMoveToLocation && (
              <MobileListRow
                icon={<IconBox />}
                label={t("cardDetailPanel.moveToLocation")}
                disabled={moveActions.isMoving}
                onClick={() => setMoveTarget("location")}
              />
            )}
          </div>
          {!drawerStorageLocation && binLocationBlock}
        </div>
      </DetailSection>
    );

  const sortTestBlock = canTestSort && currentCard && (
    <div className="flex">
      <CardSortTestButton
        card={currentCard}
        isFoil={isFoil}
        foilType={foilType}
        scannedBinNumber={scannedBinNumber}
        collectionGuid={collection?.guid}
      />
    </div>
  );

  return (
    <div className="flex h-full overflow-x-hidden">
      {cardCorrectionConfirmationDialog}
      {(shownCapturedImageUrl || referenceImageUrl) && (
        <CardImageViewer
          open={viewerOpen}
          onOpenChange={setViewerOpen}
          view={viewerView}
          onViewChange={setViewerView}
          capturedImageUrl={shownCapturedImageUrl ?? null}
          referenceImageUrl={referenceImageUrl}
          referenceAlt={selectedCard?.name ?? ""}
          download={capturedImageDownload}
          capturedSideFlip={
            capturedBackImageUrl
              ? {
                  label: toggleCapturedSideLabel,
                  isFlipped: showsCapturedBackSide,
                  onFlip: () =>
                    setBackSideScanId(
                      showsCapturedBackSide ? null : (scanId ?? null),
                    ),
                }
              : undefined
          }
          referenceBackImageUrl={
            selectedCard?.backImage?.normal || selectedCard?.backImage?.small
          }
          showOcrRegions={shownOcrRegionsVisible}
          onShowOcrRegionsChange={setShowOcrRegions}
          ocrRegions={readOcrRegions}
          printingMarks={printingMarks}
        />
      )}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        {!inCardDrawer && (
          <div className={CARD_DETAIL_TOP_BAR_CLASS}>
            <ButtonGroup className={cn("shrink-0", swipesBetweenCards && FOCUS_REVEALED_CLASS)}>
              <Button
                size="icon"
                variant="outline"
                onClick={onPrev}
                disabled={!hasPrev}
                aria-label={t("cardDetailPanel.previousCard")}
              >
                <IconChevronUp />
              </Button>
              <Button
                size="icon"
                variant="outline"
                onClick={onNext}
                disabled={!hasNext}
                aria-label={t("cardDetailPanel.nextCard")}
              >
                <IconChevronDown />
              </Button>
            </ButtonGroup>
            {!isMobile && !reviewMode && <CardDetailViewModeMenu />}
            <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
              {isTitleScrolledPast && selectedCard && (
                <CardDetailTopBarTitle card={selectedCard} name={cardName} price={headerPrice} />
              )}
              {!isMobile && viewOptionsMenu}
            </div>
            {reviewMode && onShowReviewGrid && (
              <Button
                variant="outline"
                className="shrink-0"
                onClick={onShowReviewGrid}
              >
                <IconLayoutGrid />
                {t("reviewGrid.layoutGrid")}
              </Button>
            )}
            {activityToggle}
            {scanId && !reviewMode && (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      size="icon"
                      variant="ghost"
                      className="shrink-0"
                      onClick={() => void copyCardShareLink(scanId)}
                      disabled={isCopyingShareLink}
                      aria-label={t("shareCardLink.action")}
                    >
                      <IconShare />
                    </Button>
                  }
                />
                <TooltipContent>{t("shareCardLink.action")}</TooltipContent>
              </Tooltip>
            )}
            <Button
              size="icon"
              variant="ghost"
              className="shrink-0"
              onClick={onClose}
              aria-label={t("cardDetailPanel.backToList")}
            >
              <IconX />
            </Button>
          </div>
        )}
        <div
          ref={setScrollElement}
          className={cn(CARD_DETAIL_SCROLL_CLASS, swipesBetweenCards && CARD_SWIPE_SURFACE_CLASS)}
          {...cardSwipeHandlers}
        >
          {inCardDrawer ? (
            <div className="flex flex-col gap-3">
              <CardDetailMobileHeader
                card={selectedCard}
                name={cardName}
                typeLine={typeLine}
                price={headerPrice}
                showsPrice={!!selectedCard && !editing}
                location={drawerLocation}
                statuses={drawerStatuses}
                showsThumbnail={!reviewMode}
                onOpenImage={
                  referenceImageUrl
                    ? () => {
                        setViewerView("reference");
                        setViewerOpen(true);
                      }
                    : undefined
                }
                trailing={drawerActions}
              />
              {mobileAttributeChips}
            </div>
          ) : (
            <div ref={setTitleElement}>
              <CardDetailTitle
                name={cardName}
                price={headerPrice}
                typeLine={typeLine}
                printing={
                  (reviewMode || !isMobile) &&
                  selectedCard && <CardDetailPrinting card={selectedCard} />
                }
                badges={
                  <>
                    {!(reviewMode && !isMobile) &&
                      total != null &&
                      currentIndex != null && (
                        <span className="text-xs text-foreground/70 shrink-0">
                          {currentIndex + 1} / {total}
                        </span>
                      )}
                    {reviewMode && (
                      <Badge variant="outline" className="shrink-0">
                        {t("review.badge")}
                      </Badge>
                    )}
                    {scanId ? (
                      <CardTagsMenu
                        scanId={scanId}
                        marketplaceListings={marketplaceListings}
                        isReadyToList={isReadyToList}
                        isReviewed={isReviewed}
                        isAutoReviewed={isAutoReviewed}
                        wasCorrected={wasCorrected}
                        showsAsChip={false}
                      />
                    ) : (
                      (isReviewed || wasCorrected) && (
                        <Badge variant="success" className="shrink-0">
                          <IconCheck />
                          {t("technicalDetails.reviewed")}
                        </Badge>
                      )
                    )}
                    {attributeBadgeMenus}
                    {scanId && !usesAttributeBadgeMenus && currentFoilType && (
                      <FoilFinishBadge foilType={currentFoilType} className="shrink-0" />
                    )}
                    {scanId && !usesAttributeBadgeMenus && currentStamp && (
                      <Badge variant="secondary" className="shrink-0">
                        {currentStamp}
                      </Badge>
                    )}
                    {scanId && !usesAttributeBadgeMenus && currentConditionGrade !== DEFAULT_CARD_CONDITION && (
                      <Badge variant="secondary" className="shrink-0">
                        {currentConditionLabel}
                      </Badge>
                    )}
                    {scanId &&
                      !usesAttributeBadgeMenus &&
                      currentLanguage !==
                        (selectedCard?.lang || DEFAULT_CARD_LANGUAGE) && (
                        <Badge variant="secondary" className="shrink-0">
                          {LANGUAGE_LABELS[currentLanguage] ?? currentLanguage}
                        </Badge>
                      )}
                    {copyCount != null && copyCount > 1 && (
                      <Badge variant="secondary" className="shrink-0">
                        {t("cardDetailPanel.copyOf", {
                          index: (copyIndex ?? 0) + 1,
                          count: copyCount,
                        })}
                      </Badge>
                    )}
                  </>
                }
              />
            </div>
          )}
          {attributeBadgeNotes}
          {showsFinishPrompts && scanId && !editing && !isShowingActivity && (
            <FinishChoicePrompt
              key={scanId}
              finishOptions={
                scanDraft.isDirty
                  ? []
                  : unresolvedFinishOptions(currentCard, { isFoil, foilType })
              }
              onChoose={(finish) => setCardFoilType(scanId, finish)}
            />
          )}
          {showsTokenBackPrompts && scanId && !editing && !isShowingActivity && (
            <TokenBackPrompt
              key={`token-back-${scanId}`}
              tokenBacks={
                !scanDraft.isDirty &&
                needsTokenBackChoice({ card: currentCard, stamp, reviewed: isReviewed })
                  ? (currentCard?.tokenBacks ?? [])
                  : []
              }
              onChoose={chooseTokenBack}
              onChooseNone={chooseNoTokenBack}
            />
          )}
          {scanId && currentCard?.isMissingFromCatalog && !editing && (
            <Callout
              variant="warning"
              icon={IconAlertTriangle}
              title={t("cardDetailPanel.catalogCardRemovedTitle")}
              action={
                <Button variant="outline" onClick={openCorrection}>
                  {t("cardDetailPanel.catalogCardRemovedAction")}
                </Button>
              }
            >
              {t("cardDetailPanel.catalogCardRemovedDescription", {
                name: currentCard.name,
              })}
            </Callout>
          )}
          {isShowingActivity && scanId ? (
            <CardActivityTimeline
              collectionGuid={collection?.guid}
              scanId={scanId}
              onBack={toggleActivity}
            />
          ) : currentCard && !editing ? (
            <>
              {reviewMode ? (
                <div
                  className={cn(
                    "grid items-start gap-6",
                    scanId &&
                      (showCapturedImageSlot
                        ? REVIEW_LAYOUT_WITH_SCAN_COLUMNS_CLASS
                        : REVIEW_LAYOUT_WITHOUT_SCAN_COLUMNS_CLASS),
                  )}
                >
                  <div className="flex min-w-0 flex-col gap-6 md:gap-2">
                    <div
                      className={cn(
                        "grid gap-4 md:gap-2",
                        showCapturedImageSlot
                          ? "grid-cols-2 max-w-xl"
                          : "max-w-2xs",
                      )}
                    >
                      {cardImages}
                    </div>
                    {similarMatches}
                  </div>
                  <div className="flex min-w-0 flex-col gap-6 md:gap-2">
                    {correctionSection}
                    {!inCardDrawer && scanId && scanAttributeControls}
                  </div>
                </div>
              ) : null}

              <div
                className={cn(
                  "grid gap-6",
                  !reviewMode && CARD_DETAIL_BODY_COLUMNS_CLASS,
                )}
              >
                {!reviewMode && !inCardDrawer && (
                  <div className={cn(CARD_DETAIL_IMAGES_CLASS, inCardDetailOverlay && CARD_DETAIL_OVERLAY_IMAGES_CLASS)}>{cardImages}</div>
                )}

                {!reviewMode && isMobile && similarMatches}

                {selectedCard && (
                  <div className={CARD_DETAIL_SECTIONS_CLASS}>
                    {usesFocusedSectionOrder ? (
                      <>
                        {similarMatches}

                        <CardRulesSection card={selectedCard} />

                        <CardPricesSection
                          card={selectedCard}
                          gameKey={collection?.game?.key}
                          lang={collection?.lang}
                          isFoil={draftIsFoil}
                          foilType={currentFoilType}
                          stamp={currentStamp}
                          condition={currentCondition}
                          leading={cardPricingBlock}
                          afterPriceDetails={marketplaceListingsBlock}
                        />

                        {printingsGame && (
                          <CardPrintingsSection
                            card={selectedCard}
                            game={printingsGame}
                            purpose="changeCopy"
                            condition={currentCondition}
                            onSelectPrinting={handleSelect}
                          />
                        )}

                        {scanId && (
                          <CardLocationSection
                            scanId={scanId}
                            collectionGuid={collection?.guid}
                            canEdit={!extraActions}
                          >
                            {binLocationBlock}
                            {moveButtons}
                          </CardLocationSection>
                        )}

                        {(hasScanOrigin || canTestSort) && (
                          <DetailSection title={t("cardDetailPanel.scanHistory")}>
                            <div className="flex flex-col gap-4 md:gap-2">
                              {scanOriginBlock}
                              {sortTestBlock}
                            </div>
                          </DetailSection>
                        )}
                      </>
                    ) : (
                      <>
                        {scanId && !inCardDrawer && (
                          <CardStorageLocationSection
                            scanId={scanId}
                            collectionGuid={collection?.guid}
                            canEdit={!extraActions}
                          />
                        )}

                        <CardRulesSection
                          card={selectedCard}
                          showsName={!inCardDrawer}
                        />

                        {!reviewMode && scanId && !inCardDrawer && scanAttributeControls}

                        <CardPricesSection
                          card={selectedCard}
                          gameKey={collection?.game?.key}
                          lang={collection?.lang}
                          isFoil={draftIsFoil}
                          foilType={currentFoilType}
                          stamp={currentStamp}
                          condition={currentCondition}
                          leading={inCardDrawer && cardPricingBlock}
                          afterPriceDetails={
                            inCardDrawer && marketplaceListingsBlock
                          }
                        >
                          {!inCardDrawer && cardPricingBlock}
                        </CardPricesSection>

                        {printingsGame && (
                          <CardPrintingsSection
                            card={selectedCard}
                            game={printingsGame}
                            purpose="changeCopy"
                            condition={currentCondition}
                            onSelectPrinting={handleSelect}
                          />
                        )}

                        {mobileLocationSection}

                        {moveButtons}

                        {(hasScanOrigin ||
                          canTestSort ||
                          (!inCardDrawer &&
                            (binNumber != null ||
                              listedOnMarketplaces.length > 0))) && (
                          <DetailSection title={t("cardDetailPanel.thisScan")}>
                            <div className="flex flex-col gap-4 md:gap-2">
                              {scanOriginBlock}
                              {!inCardDrawer && marketplaceListingsBlock}
                              {!inCardDrawer && binLocationBlock}
                              {sortTestBlock}
                            </div>
                          </DetailSection>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>

              {!isMobile && !reviewMode && showTechnicalDetails && scanId && (
                <CardTechnicalDetails
                  scanId={scanId}
                  card={currentCard}
                  lowConfidenceMatch={lowConfidenceMatch}
                  wasCorrected={wasCorrected}
                  isReviewed={isReviewed}
                />
              )}
            </>
          ) : (
            <CardCorrectionSearch
              collectionGuid={collection?.guid}
              initialQuery={selectedCard?.name}
              capturedImage={showCapturedImageSlot ? capturedImage : undefined}
              onSelect={handleSelect}
              onCancel={stopEditing}
            />
          )}
        </div>
        {currentCard && !editing && inCardDrawer ? (
          <div className="shrink-0 border-t bg-background/80 p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur-2xl">
            <div className="flex items-center gap-1.5">
              <Button
                size="icon"
                variant="outline"
                className={cn(swipesBetweenCards && "not-focus-visible:sr-only")}
                onClick={onPrev}
                disabled={!hasPrev}
                aria-label={t("cardDetailPanel.previousCard")}
              >
                <IconChevronLeft />
              </Button>
              {reviewMode ? (
                <Button className="flex-1" onClick={acceptInReview}>
                  <IconCheck />
                  {hasNext ? t("review.acceptNext") : t("review.acceptFinish")}
                </Button>
              ) : canMarkMatchCorrect ? (
                <Button className="flex-1" onClick={markMatchCorrect}>
                  <IconCheck />
                  {t("cardDetailPanel.markCorrect")}
                </Button>
              ) : (
                <span className="flex-1 text-center text-xs text-foreground/70 tabular-nums">
                  {total != null && currentIndex != null
                    ? `${currentIndex + 1} / ${total}`
                    : null}
                </span>
              )}
              <Button
                size="icon"
                variant="outline"
                className={cn(swipesBetweenCards && "not-focus-visible:sr-only")}
                onClick={onNext}
                disabled={!hasNext}
                aria-label={t("cardDetailPanel.nextCard")}
              >
                <IconChevronRight />
              </Button>
            </div>
          </div>
        ) : currentCard && !editing ? (
          <div className={CARD_DETAIL_ACTION_BAR_CLASS}>
            <div className={CARD_DETAIL_ACTION_ROW_CLASS}>
              {reviewMode && (
                <Button onClick={acceptInReview}>
                  <IconCheck />
                  {hasNext ? t("review.acceptNext") : t("review.acceptFinish")}
                  <HotkeyHint id="reviewAccept" />
                </Button>
              )}
              {canMarkMatchCorrect && (
                <Button
                  variant="outline"
                  onClick={markMatchCorrect}
                  title={t("cardDetailPanel.markCorrectTitle")}
                >
                  <IconCheck />
                  {t("cardDetailPanel.markCorrect")}
                  <HotkeyHint id="cardMarkCorrect" />
                </Button>
              )}
              {!reviewMode && (
                <Button variant="outline" onClick={startEditing}>
                  <IconPencil />
                  {t("cardPicker.correctCard")}
                  <HotkeyHint id="cardCorrect" />
                </Button>
              )}
              {extraActions?.map((action) => (
                <Button
                  key={action.key}
                  variant={action.destructive ? "destructive" : "outline"}
                  disabled={action.disabled}
                  onClick={action.onSelect}
                >
                  {action.icon}
                  {action.label}
                  {action.hotkeyId && <HotkeyHint id={action.hotkeyId} />}
                </Button>
              ))}
              {onRemove && (
                <Button
                  variant="destructive"
                  onClick={
                    storageLocation
                      ? () => setConfirmRemoveOpen(true)
                      : onRemove
                  }
                >
                  <IconTrash className="size-4" />
                  {t("cardPicker.remove")}
                  <HotkeyHint id="cardRemove" />
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="shrink-0 bg-background/80 backdrop-blur-2xl p-2 border-t">
            <div className="flex items-center w-full">
              <Button variant="outline" onClick={stopEditing}>
                {t("cardDetailPanel.cancel")}
                <HotkeyHint id="cardClose" />
              </Button>
            </div>
          </div>
        )}
      </div>
      {inCardDrawer && (
        <CardDetailActionsSheet
          open={actionsOpen}
          onOpenChange={setActionsOpen}
          title={cardName}
          actions={[
            {
              key: "correct",
              label: t("cardPicker.correctCard"),
              icon: <IconPencil />,
              onSelect: reviewMode
                ? () => requestAnimationFrame(focusCorrectionSearch)
                : startEditing,
            },
            ...(scanId && !reviewMode
              ? [
                  {
                    key: "share",
                    label: t("shareCardLink.action"),
                    icon: <IconShare />,
                    disabled: isCopyingShareLink,
                    onSelect: () => void copyCardShareLink(scanId),
                  },
                ]
              : []),
            ...(moveActions.canMoveToLocation
              ? [
                  {
                    key: "move-to-location",
                    label: t("cardDetailPanel.moveToLocation"),
                    icon: <IconBox />,
                    disabled: moveActions.isMoving,
                    onSelect: () => setMoveTarget("location"),
                  },
                ]
              : []),
            ...(moveActions.canMoveToCollection
              ? [
                  {
                    key: "move-to-collection",
                    label: t("cardDetailPanel.moveToCollection"),
                    icon: <IconFolders />,
                    disabled: moveActions.isMoving,
                    onSelect: () => setMoveTarget("collection"),
                  },
                ]
              : []),
            ...(reviewMode && onShowReviewGrid
              ? [
                  {
                    key: "review-grid",
                    label: t("reviewGrid.layoutGrid"),
                    icon: <IconLayoutGrid />,
                    onSelect: onShowReviewGrid,
                  },
                ]
              : []),
            ...(extraActions ?? []),
            ...(onRemove
              ? [
                  {
                    key: "remove",
                    label: t("cardPicker.remove"),
                    icon: <IconTrash />,
                    destructive: true,
                    onSelect: storageLocation
                      ? () => setConfirmRemoveOpen(true)
                      : onRemove,
                  },
                ]
              : []),
          ]}
        />
      )}
      {choosesOtherSide && (
        <OtherSideDialog
          open={isChoosingOtherSide}
          onOpenChange={setIsChoosingOtherSide}
          sides={selectedCard?.tokenBacks ?? []}
          selectedSide={currentStamp}
          onChange={(side) => scanDraft.setStamp(side)}
        />
      )}
      {inCardDrawer && (
        <CardDetailActionsSheet
          open={attributePicker != null}
          onOpenChange={(open) => {
            if (!open) setAttributePicker(null);
          }}
          title={
            attributePicker === "foil"
              ? t("foil")
              : attributePicker === "stamp"
                ? stampLabel
                : attributePicker === "condition"
                  ? t("condition.label")
                  : t("language")
          }
          actions={
            attributePicker === "foil"
              ? [null, ...cardFoilOptions].map((type) => ({
                  key: type ?? "none",
                  label: type ?? t("foilNone"),
                  icon: type === currentFoilType ? <IconCheck /> : null,
                  onSelect: () => scanDraft.setFoilType(type),
                }))
              : attributePicker === "stamp"
                ? [null, ...cardStampOptions].map((option) => ({
                    key: option ?? "none",
                    label: option ?? stampNoneLabel,
                    icon: option === currentStamp ? <IconCheck /> : null,
                    onSelect: () => scanDraft.setStamp(option),
                  }))
                : attributePicker === "condition"
                  ? conditionGrades.choices.map((choice) => ({
                      key: choice.value,
                      label: choice.label,
                      icon: choice.value === currentConditionGrade ? <IconCheck /> : null,
                      onSelect: () => chooseConditionGrade(choice.value),
                    }))
                  : languageOptions.map((option) => ({
                      key: option,
                      label: LANGUAGE_LABELS[option] ?? option,
                      icon: option === currentLanguage ? <IconCheck /> : null,
                      onSelect: () =>
                        void chooseLanguage(option).then((isAvailable) => {
                          if (isAvailable === false)
                            toast.error(languageUnavailableMessage(option));
                        }),
                    }))
          }
        />
      )}
      {scanId && (
        <MoveToLocationDialog
          open={moveTarget != null}
          count={1}
          excludedLocationGuid={moveActions.storageLocationGuid}
          isMoving={moveActions.isMoving}
          showLocations={moveTarget !== "collection"}
          sourceCollectionGuid={collection?.guid}
          onOpenChange={(open) => {
            if (!open) setMoveTarget(null);
          }}
          onMove={moveActions.moveToLocation}
          onMoveToCollection={
            moveTarget === "collection"
              ? moveActions.moveToCollection
              : undefined
          }
        />
      )}
      {onRemove && (
        <DeleteDialog
          open={confirmRemoveOpen}
          onOpenChange={setConfirmRemoveOpen}
          title={t("removeDialog.title", { name: cardName })}
          description={t("removeDialog.description")}
          confirmLabel={t("cardPicker.remove")}
          focusConfirm
          onConfirm={onRemove}
        >
          <StorageDeleteWarning
            storedCount={storageLocation ? 1 : 0}
            total={1}
            location={storageLocation}
            className="mt-4"
          />
        </DeleteDialog>
      )}
      <SaveBar
        show={scanDraft.isDirty}
        isSaving={scanDraft.isSaving}
        onSave={scanDraft.save}
        onDiscard={scanDraft.discard}
      />
      <UnsavedChangesGuard
        isDirty={scanDraft.isDirty}
        onDiscard={scanDraft.discard}
      />
    </div>
  );
}
