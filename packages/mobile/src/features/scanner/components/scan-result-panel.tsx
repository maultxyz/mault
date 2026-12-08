import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { canFixScanInPlace, MISSING_PRICE_TEXT } from "@magic-vault/shared";
import { CardArt } from "@/components/cards/card-art";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { CameraNoticeAction } from "@/features/scanner/components/camera-notice-action";
import { ScanGiftWrap } from "@/features/scanner/components/scan-gift-wrap";
import { ScanResultAlternatives } from "@/features/scanner/components/scan-result-alternatives";
import { ScanSaveStateLine } from "@/features/scanner/components/scan-save-state-line";
import { usePricing } from "@/hooks/use-pricing";
import { useTheme } from "@/hooks/use-theme";
import { cardArtSources } from "@/lib/card-art";
import { CARD_ASPECT_RATIO } from "@/lib/constants/collections";
import { SCAN_RESULT_PANEL_ART_WIDTH } from "@/lib/constants/scanner";
import { CARD_THUMBNAIL_RADIUS, RADIUS, SPACING } from "@/lib/constants/theme";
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
}: ScanResultPanelProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const pricing = usePricing();
  const card = entry.card;
  const isUnsure = !!card && !!entry.lowConfidence;
  const canChange = canFixScanInPlace(entry.saveState) && !isSwapping;
  const price = card ? pricing.priceOf(card, { isFoil: !!entry.isFoil, foilType: entry.foilType }, entry.condition) : null;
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
  const binLabel = entry.binNumber != null ? t("scan.panel.bin", { number: entry.binNumber }) : null;

  return (
    <View
      style={{
        gap: SPACING.sm,
        padding: SPACING.md,
        borderRadius: RADIUS.md,
        backgroundColor: colors.cameraScrim,
        borderWidth: 2,
        borderColor: isUnsure || !card ? colors.warning : "transparent",
      }}
    >
      {isUnsure || !card ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
          <Icon name="warning" size={16} color={colors.warning} />
          <AppText size="sm" weight="semibold" style={{ color: colors.onCamera }}>
            {card ? t("scan.result.checkMatch") : t("scan.panel.unmatchedTitle")}
          </AppText>
        </View>
      ) : null}
      <View
        accessible
        accessibilityLabel={[
          card ? card.name : t("scan.panel.unmatchedTitle"),
          printingText,
          detailText,
          binLabel,
          t(`scan.panel.saveState.${entry.saveState}`),
        ]
          .filter(Boolean)
          .join(", ")}
        style={{ flexDirection: "row", alignItems: "center", gap: SPACING.md }}
      >
        <ScanGiftWrap scanId={entry.scanId} isVisible={isVisible}>
          <CardArt
            {...art}
            accessible={false}
            contentFit="cover"
            style={{
              width: SCAN_RESULT_PANEL_ART_WIDTH,
              aspectRatio: CARD_ASPECT_RATIO,
              borderRadius: CARD_THUMBNAIL_RADIUS,
            }}
          />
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
          <View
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
          </View>
        ) : null}
      </View>
      {card && showsAlternatives && entry.alternatives.length > 0 ? (
        <ScanResultAlternatives
          alternatives={entry.alternatives}
          disabled={!canChange}
          onPick={onPickAlternative}
          onSearch={onFix}
        />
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
      </View>
    </View>
  );
}
