import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { canFixScanInPlace, MISSING_PRICE_TEXT } from "@magic-vault/shared";
import { CardArt } from "@/components/cards/card-art";
import { ScanPhoto } from "@/components/cards/scan-photo";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { CameraNoticeAction } from "@/features/scanner/components/camera-notice-action";
import { ScanGiftWrap } from "@/features/scanner/components/scan-gift-wrap";
import { ScanMarkRow } from "@/features/scanner/components/scan-mark-row";
import { ScanResultAlternatives } from "@/features/scanner/components/scan-result-alternatives";
import { ScanSaveStateLine } from "@/features/scanner/components/scan-save-state-line";
import { useLayoutMotion } from "@/hooks/use-layout-motion";
import { usePricing } from "@/hooks/use-pricing";
import { useTheme } from "@/hooks/use-theme";
import { cardArtSources } from "@/lib/card-art";
import { POP_ENTERING, RISE_ENTERING, ROW_EXITING } from "@/lib/constants/motion";
import { CARD_ASPECT_RATIO } from "@/lib/constants/collections";
import {
  SCAN_RESULT_PANEL_ART_WIDTH,
  SCAN_RESULT_PANEL_DISMISS_DISTANCE,
  SCAN_RESULT_PANEL_DISMISS_MS,
  SCAN_RESULT_PANEL_DISMISS_VELOCITY,
  SCAN_RESULT_PANEL_SWIPE_ACTIVATION_OFFSET,
  SCAN_RESULT_PANEL_SWIPE_FAIL_OFFSET,
} from "@/lib/constants/scanner";
import { CARD_THUMBNAIL_RADIUS, RADIUS, SPACING } from "@/lib/constants/theme";
import { PRESSED_OPACITY } from "@/lib/constants/ui";
import type { ScanResultPanelProps } from "@/lib/interfaces/scanner";
import { absoluteUrl } from "@/lib/url";

export function ScanResultPanel({
  entry,
  isVisible,
  canRetry,
  isSwapping,
  showsAlternatives,
  showsFinish,
  onFix,
  onUndo,
  onRetry,
  onSearchByName,
  onPickAlternative,
  onDismiss,
  onOpenCard,
  marking,
}: ScanResultPanelProps) {
  const whenMotionAllowed = useLayoutMotion();
  const { t } = useTranslation();
  const colors = useTheme();
  const pricing = usePricing();
  const card = entry.card;
  const isUnsure = !!card && !!entry.lowConfidence;
  const canChange = canFixScanInPlace(entry.saveState) && !isSwapping;
  const price = card ? pricing.priceOf(card, { isFoil: !!entry.isFoil, foilType: entry.foilType, stamp: entry.stamp }, entry.condition) : null;
  const priceText = price != null ? pricing.format(price) : MISSING_PRICE_TEXT;
  const finishText = entry.isFoil ? (entry.foilType ?? t("cardDetail.foil")) : t("scan.options.notFoil");
  const printingText = card
    ? [card.set.toUpperCase(), card.collectorNumber ? t("scan.panel.collectorNumber", { number: card.collectorNumber }) : null]
        .filter(Boolean)
        .join(" · ")
    : t("scan.panel.unmatchedDescription");
  const detailText = card
    ? [priceText, entry.condition ?? null, showsFinish ? finishText : null].filter(Boolean).join(" · ")
    : null;
  const art = card
    ? cardArtSources(card.image)
    : { imageUrl: absoluteUrl(entry.capturedImageUrl), placeholderUrl: null };
  const artStyle = { width: SCAN_RESULT_PANEL_ART_WIDTH, aspectRatio: CARD_ASPECT_RATIO, borderRadius: CARD_THUMBNAIL_RADIUS };
  const binLabel = entry.binNumber != null ? t("scan.panel.bin", { number: entry.binNumber }) : null;
  const { width: screenWidth } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const swipeOffset = useSharedValue(0);
  useEffect(() => {
    swipeOffset.value = 0;
  }, [entry.scanId, swipeOffset]);
  const swipeToDismiss = Gesture.Pan()
    .activeOffsetX([-SCAN_RESULT_PANEL_SWIPE_ACTIVATION_OFFSET, SCAN_RESULT_PANEL_SWIPE_ACTIVATION_OFFSET])
    .failOffsetY([-SCAN_RESULT_PANEL_SWIPE_FAIL_OFFSET, SCAN_RESULT_PANEL_SWIPE_FAIL_OFFSET])
    .onUpdate((event) => {
      swipeOffset.value = event.translationX;
    })
    .onEnd((event) => {
      const isDismissed =
        Math.abs(event.translationX) > SCAN_RESULT_PANEL_DISMISS_DISTANCE ||
        Math.abs(event.velocityX) > SCAN_RESULT_PANEL_DISMISS_VELOCITY;
      if (!isDismissed) {
        swipeOffset.value = reduceMotion ? 0 : withSpring(0);
        return;
      }
      if (reduceMotion) {
        scheduleOnRN(onDismiss);
        return;
      }
      const direction = Math.sign(event.translationX || event.velocityX);
      swipeOffset.value = withTiming(direction * screenWidth, { duration: SCAN_RESULT_PANEL_DISMISS_MS }, (finished) => {
        if (finished) scheduleOnRN(onDismiss);
      });
    });
  const swipeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: swipeOffset.value }],
    opacity: 1 - Math.min(Math.abs(swipeOffset.value) / screenWidth, 1),
  }));

  return (
    <Animated.View entering={whenMotionAllowed(RISE_ENTERING)} exiting={whenMotionAllowed(ROW_EXITING)}>
      <Animated.View
        style={[swipeStyle, {
          gap: SPACING.sm,
          padding: SPACING.md,
          borderRadius: RADIUS.lg,
          backgroundColor: colors.cameraScrim,
          borderWidth: 2,
          borderColor: isUnsure || !card ? colors.warning : "transparent",
        }]}
      >
        {isUnsure || !card ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
            <Icon name="warning" size={16} color={colors.warning} />
            <AppText size="sm" weight="semibold" style={{ color: colors.onCamera }}>
              {card ? t("scan.result.checkMatch") : t("scan.panel.unmatchedTitle")}
            </AppText>
          </View>
        ) : null}
        <GestureDetector gesture={swipeToDismiss}>
          <Pressable
            accessible
            accessibilityRole={card && onOpenCard ? "button" : undefined}
            accessibilityHint={card && onOpenCard ? t("scan.panel.openCardHint") : undefined}
            disabled={!card || !onOpenCard}
            onPress={onOpenCard}
            accessibilityLabel={[
              card ? card.name : t("scan.panel.unmatchedTitle"),
              printingText,
              detailText,
              binLabel,
              t(`scan.panel.saveState.${entry.saveState}`),
            ]
              .filter(Boolean)
              .join(", ")}
            style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: SPACING.md, opacity: pressed ? PRESSED_OPACITY : 1 })}
          >
            <ScanGiftWrap scanId={entry.scanId} isVisible={isVisible}>
              {card ? (
                <CardArt {...art} accessible={false} contentFit="cover" style={artStyle} />
              ) : (
                <ScanPhoto imageUrl={art.imageUrl} style={artStyle} />
              )}
            </ScanGiftWrap>
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              {card ? (
                <AppText size="base" weight="semibold" numberOfLines={1} style={{ color: colors.onCamera }}>
                  {card.name}
                </AppText>
              ) : null}
              <AppText size="xs" numberOfLines={card ? 1 : 2} style={{ color: colors.onCamera }}>
                {printingText}
              </AppText>
              {detailText ? (
                <AppText size="xs" numberOfLines={1} style={{ color: colors.onCamera, fontVariant: ["tabular-nums"] }}>
                  {detailText}
                </AppText>
              ) : null}
              <ScanSaveStateLine entry={entry} />
            </View>
            {binLabel ? (
              <Animated.View
                key={entry.scanId}
                entering={whenMotionAllowed(POP_ENTERING)}
                style={{
                  paddingHorizontal: SPACING.md,
                  paddingVertical: SPACING.xs,
                  borderRadius: RADIUS.sm,
                  backgroundColor: colors.primary,
                }}
              >
                <AppText size="xl" weight="bold" style={{ color: colors.primaryForeground, fontVariant: ["tabular-nums"] }}>
                  {binLabel}
                </AppText>
              </Animated.View>
            ) : null}
          </Pressable>
        </GestureDetector>
        {card && showsAlternatives && entry.alternatives.length > 0 ? (
          <ScanResultAlternatives
            alternatives={entry.alternatives}
            disabled={!canChange}
            onPick={onPickAlternative}
            onSearch={onFix}
          />
        ) : null}
        {card && marking?.isOpen ? (
          <ScanMarkRow entry={entry} foilTypes={marking.foilTypes} onMark={marking.onMark} />
        ) : null}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
          {card ? (
            <>
              <CameraNoticeAction
                label={t("scan.panel.fix")}
                accessibilityHint={canChange ? t("scan.panel.fixHint") : t("scan.panel.waitForSave")}
                disabled={!canChange}
                onPress={onFix}
              />
              <CameraNoticeAction
                label={t("scan.panel.undo")}
                accessibilityHint={canChange ? t("scan.panel.undoHint") : t("scan.panel.waitForSave")}
                disabled={!canChange}
                onPress={onUndo}
              />
              {marking ? (
                <CameraNoticeAction
                  label={t("scan.panel.mark")}
                  accessibilityHint={t("scan.panel.markHint")}
                  isExpanded={marking.isOpen}
                  onPress={() => marking.onOpenChange(!marking.isOpen)}
                />
              ) : null}
            </>
          ) : (
            <>
              {canRetry ? <CameraNoticeAction label={t("scan.unmatchedRecovery.retry")} onPress={onRetry} /> : null}
              <CameraNoticeAction
                label={t("scan.unmatchedRecovery.searchByName")}
                disabled={!canFixScanInPlace(entry.saveState)}
                accessibilityHint={canFixScanInPlace(entry.saveState) ? undefined : t("scan.panel.waitForSave")}
                onPress={onSearchByName}
              />
            </>
          )}
          <CameraNoticeAction label={t("scan.panel.hide")} accessibilityHint={t("scan.panel.hideHint")} onPress={onDismiss} />
        </View>
      </Animated.View>
    </Animated.View>
  );
}
