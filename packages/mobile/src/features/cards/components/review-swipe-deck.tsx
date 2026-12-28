import { LANGUAGE_LABELS, needsTokenBackChoice, orderReviewSwipeCards, reviewSwipeCardKey } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useConditionGrades } from "@/hooks/use-condition-grades";
import { useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { CardArt } from "@/components/cards/card-art";
import { CardImageViewer } from "@/components/cards/card-image-viewer";
import { ScanPhoto } from "@/components/cards/scan-photo";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { Surface } from "@/components/ui/surface";
import { CardImageFrame } from "@/features/cards/components/card-detail-art";
import { scanImageQueryOptions } from "@/features/collections/api/collection-cards";
import { useTheme } from "@/hooks/use-theme";
import { cardArtSources } from "@/lib/card-art";
import {
  CARD_SWIPE_ACTIVATION_OFFSET,
  CARD_SWIPE_FAIL_OFFSET,
  CARD_SWIPE_FLING_VELOCITY,
  CARD_SWIPE_MIN_FLING_DISTANCE,
  REVIEW_SWIPE_DISTANCE,
  REVIEW_SWIPE_LEAVE_MS,
  REVIEW_SWIPE_MAX_TILT_DEGREES,
} from "@/lib/constants/cards";
import { SELECTION_SPRING } from "@/lib/constants/motion";
import { BADGE_RADIUS, SPACING } from "@/lib/constants/theme";
import { playSelectionHaptic } from "@/lib/haptics";
import type {
  CardImageViewerImage,
  ReviewSwipeBadgeProps,
  ReviewSwipeCardProps,
  ReviewSwipeDeckProps,
  ReviewSwipeDirection,
  ReviewSwipeExit,
} from "@/lib/interfaces/cards";
import { absoluteUrl } from "@/lib/url";

function ReviewSwipeBadge({ direction, offset }: ReviewSwipeBadgeProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const isApprove = direction === "approve";
  const color = isApprove ? colors.successForeground : colors.warningForeground;
  const badgeStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, (isApprove ? offset.value : -offset.value) / REVIEW_SWIPE_DISTANCE)),
  }));
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          position: "absolute",
          top: SPACING.md,
          ...(isApprove ? { left: SPACING.md } : { right: SPACING.md }),
          flexDirection: "row",
          alignItems: "center",
          gap: SPACING.xs,
          paddingHorizontal: SPACING.md,
          paddingVertical: SPACING.sm,
          borderRadius: BADGE_RADIUS,
          backgroundColor: isApprove ? colors.successMuted : colors.warningMuted,
        },
        badgeStyle,
      ]}
    >
      <Icon name={isApprove ? "check" : "edit"} size={20} color={color} />
      <AppText weight="semibold" style={{ color }}>
        {t(isApprove ? "reviewGrid.accept" : "reviewGrid.fix")}
      </AppText>
    </Animated.View>
  );
}

function ReviewSwipeCard({
  card,
  attributes,
  autoCheckOutcome,
  isAutoChecking,
  areTokenBacksEnabled,
  isTop,
  exitDirection,
  onSwipe,
}: ReviewSwipeCardProps) {
  const { t } = useTranslation();
  const conditionGrades = useConditionGrades();
  const colors = useTheme();
  const reduceMotion = useReducedMotion();
  const { width: screenWidth } = useWindowDimensions();
  const image = useQuery(scanImageQueryOptions(card.collectionGuid, card.scanId));
  const capturedUrl = absoluteUrl(image.data?.capturedImageUrl);
  const matchedArt = cardArtSources(card.card.image);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const offset = useSharedValue(0);
  const isLeaving = useSharedValue(false);
  const onSwipeRef = useRef(onSwipe);
  useEffect(() => {
    onSwipeRef.current = onSwipe;
  }, [onSwipe]);
  const finishSwipe = (direction: ReviewSwipeDirection) => onSwipeRef.current(direction);

  useEffect(() => {
    if (!exitDirection || isLeaving.value) return;
    const finishExit = () => onSwipeRef.current(exitDirection);
    isLeaving.value = true;
    if (reduceMotion) {
      finishExit();
      return;
    }
    const target = exitDirection === "approve" ? screenWidth * 1.5 : -screenWidth * 1.5;
    offset.value = withTiming(target, { duration: REVIEW_SWIPE_LEAVE_MS }, (isFinished) => {
      if (isFinished) scheduleOnRN(finishExit);
    });
  }, [exitDirection, isLeaving, offset, reduceMotion, screenWidth]);

  const swipe = Gesture.Pan()
    .enabled(isTop)
    .maxPointers(1)
    .activeOffsetX([-CARD_SWIPE_ACTIVATION_OFFSET, CARD_SWIPE_ACTIVATION_OFFSET])
    .failOffsetY([-CARD_SWIPE_FAIL_OFFSET, CARD_SWIPE_FAIL_OFFSET])
    .onUpdate(({ translationX }) => {
      if (!isLeaving.value) offset.value = translationX;
    })
    .onEnd(({ translationX, velocityX }) => {
      if (isLeaving.value) return;
      const isFling =
        Math.abs(translationX) > CARD_SWIPE_MIN_FLING_DISTANCE &&
        Math.abs(velocityX) > CARD_SWIPE_FLING_VELOCITY &&
        Math.sign(velocityX) === Math.sign(translationX);
      if (!isFling && Math.abs(translationX) < REVIEW_SWIPE_DISTANCE) return;
      const direction = translationX > 0 ? "approve" : "fix";
      isLeaving.value = true;
      if (reduceMotion) {
        scheduleOnRN(finishSwipe, direction);
        return;
      }
      offset.value = withTiming(
        Math.sign(translationX) * screenWidth * 1.5,
        { duration: REVIEW_SWIPE_LEAVE_MS },
        (isFinished) => {
          if (isFinished) scheduleOnRN(finishSwipe, direction);
        },
      );
    })
    .onFinalize(() => {
      if (!isLeaving.value) offset.value = reduceMotion ? 0 : withSpring(0, SELECTION_SPRING);
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: offset.value },
      { rotate: reduceMotion ? "0deg" : `${(offset.value / screenWidth) * REVIEW_SWIPE_MAX_TILT_DEGREES}deg` },
    ],
  }));

  const needsTokenBack = areTokenBacksEnabled && needsTokenBackChoice({ card: card.card, stamp: attributes.stamp });
  const attributeSummary = [
    conditionGrades.labelOf(attributes),
    attributes.foilType ?? t("cardDetail.foilNone"),
    needsTokenBack ? t("tokenBack.badge") : attributes.stamp,
    LANGUAGE_LABELS[attributes.language] ?? attributes.language,
  ]
    .filter(Boolean)
    .join(" · ");
  const viewerImages: CardImageViewerImage[] = [
    ...(capturedUrl
      ? [
          {
            title: t("cardDetail.viewerScan"),
            imageUrl: capturedUrl,
            isScanPhoto: true,
            accessibilityLabel: t("cardDetail.capturedScan"),
          },
        ]
      : []),
    ...(matchedArt.imageUrl
      ? [
          {
            title: t("cardDetail.viewerCard"),
            imageUrl: matchedArt.imageUrl,
            placeholderUrl: matchedArt.placeholderUrl,
            accessibilityLabel: card.card.name,
          },
        ]
      : []),
  ];

  return (
    <GestureDetector gesture={swipe}>
      <Animated.View
        pointerEvents={isTop ? "auto" : "none"}
        accessibilityElementsHidden={!isTop}
        importantForAccessibility={isTop ? "auto" : "no-hide-descendants"}
        style={[isTop ? { zIndex: 1 } : { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, overflow: "hidden" }, cardStyle]}
      >
        <Surface padded={false} style={{ padding: SPACING.md, gap: SPACING.md }}>
          {isAutoChecking ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }} accessibilityLiveRegion="polite">
              <Icon name="scan" size={16} color={colors.primaryText} />
              <AppText size="xs" weight="medium" tone="primary">
                {t("reviewGrid.autoCheckCheckingCard")}
              </AppText>
            </View>
          ) : null}
          <View style={{ flexDirection: "row", gap: SPACING.sm }}>
            <View style={{ flex: 1, gap: SPACING.xs }}>
              <AppText size="xs" tone="secondary">
                {t("cardDetail.capturedScan")}
              </AppText>
              <CardImageFrame
                onPress={capturedUrl ? () => setViewerIndex(0) : undefined}
                accessibilityLabel={t("cardDetail.capturedScan")}
              >
                {capturedUrl ? (
                  <ScanPhoto imageUrl={capturedUrl} />
                ) : image.isPending ? (
                  <Skeleton height="100%" radius={0} />
                ) : (
                  <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: SPACING.xs, padding: SPACING.sm }}>
                    <Icon name="photoOff" size={18} color={colors.mutedForeground} />
                    <AppText size="xs" tone="secondary" style={{ textAlign: "center" }}>
                      {t("reviewGrid.noPhoto")}
                    </AppText>
                  </View>
                )}
              </CardImageFrame>
            </View>
            <View style={{ flex: 1, gap: SPACING.xs }}>
              <AppText size="xs" tone="secondary">
                {t("cardDetail.matchedCard")}
              </AppText>
              <CardImageFrame
                onPress={matchedArt.imageUrl ? () => setViewerIndex(viewerImages.length - 1) : undefined}
                accessibilityLabel={card.card.name}
              >
                {matchedArt.imageUrl ? (
                  <CardArt {...matchedArt} accessible={false} style={{ flex: 1 }} contentFit="cover" />
                ) : null}
              </CardImageFrame>
            </View>
          </View>
          <View>
            <AppText size="lg" weight="semibold">
              {card.card.name}
            </AppText>
            <AppText size="sm" tone="secondary">
              {[card.card.setName, card.card.set.toUpperCase(), `#${card.card.collectorNumber}`].filter(Boolean).join(" · ")}
            </AppText>
            <AppText size="sm" tone="secondary">
              {attributeSummary}
            </AppText>
          </View>
          {autoCheckOutcome && autoCheckOutcome.verdict !== "confirmed" ? (
            <View style={{ flexDirection: "row", alignItems: "flex-start", gap: SPACING.xs }}>
              <Icon name="warning" size={16} color={colors.warningForeground} />
              <AppText size="xs" tone="warning" style={{ flex: 1 }}>
                {autoCheckOutcome.suggestedCardName
                  ? t("reviewGrid.autoCheckDifferent", { name: autoCheckOutcome.suggestedCardName })
                  : t("reviewGrid.autoCheckUnsure")}
              </AppText>
            </View>
          ) : null}
        </Surface>
        <ReviewSwipeBadge direction="approve" offset={offset} />
        <ReviewSwipeBadge direction="fix" offset={offset} />
        <CardImageViewer
          visible={viewerIndex !== null}
          images={viewerImages}
          initialIndex={viewerIndex ?? 0}
          onClose={() => setViewerIndex(null)}
        />
      </Animated.View>
    </GestureDetector>
  );
}

export function ReviewSwipeDeck({
  cards,
  attributesOf,
  autoCheckOutcomes,
  checkingScanIds,
  areTokenBacksEnabled,
  onApprove,
  onFix,
}: ReviewSwipeDeckProps) {
  const { t } = useTranslation();
  const [exit, setExit] = useState<ReviewSwipeExit | null>(null);
  const [sentToBackScanIds, setSentToBackScanIds] = useState<string[]>([]);
  const [topCard, nextCard] = orderReviewSwipeCards(cards, sentToBackScanIds);
  if (!topCard) return null;
  const leaveTowards = (direction: ReviewSwipeDirection) => setExit({ scanId: topCard.scanId, direction });

  return (
    <View style={{ gap: SPACING.lg }}>
      <View>
        {(nextCard ? [nextCard, topCard] : [topCard]).map((card) => (
          <ReviewSwipeCard
            key={reviewSwipeCardKey(card, sentToBackScanIds)}
            card={card}
            attributes={attributesOf(card)}
            autoCheckOutcome={autoCheckOutcomes.get(card.scanId)}
            isAutoChecking={checkingScanIds.has(card.scanId)}
            areTokenBacksEnabled={areTokenBacksEnabled}
            isTop={card === topCard}
            exitDirection={exit?.scanId === card.scanId ? exit.direction : null}
            onSwipe={(direction) => {
              setExit(null);
              playSelectionHaptic();
              if (direction === "approve") onApprove(card);
              else {
                setSentToBackScanIds((previous) => [...previous, card.scanId]);
                onFix(card);
              }
            }}
          />
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: SPACING.sm }}>
        <Button
          style={{ flex: 1 }}
          variant="secondary"
          icon="edit"
          label={t("reviewGrid.fix")}
          onPress={() => leaveTowards("fix")}
        />
        <Button style={{ flex: 1 }} icon="check" label={t("reviewGrid.accept")} onPress={() => leaveTowards("approve")} />
      </View>
      <AppText size="sm" tone="secondary" style={{ textAlign: "center" }}>
        {t("reviewGrid.swipeHint")}
      </AppText>
    </View>
  );
}
