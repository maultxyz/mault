import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { comesInFoilAndPlain, detectedFoilFamily } from "@magic-vault/shared";
import { ScanPhoto } from "@/components/cards/scan-photo";
import { AppText } from "@/components/ui/app-text";
import { CheckboxIndicator } from "@/components/ui/checkbox-indicator";
import { Icon } from "@/components/ui/icon";
import { Pill } from "@/components/ui/pill";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import { canIncludeBatchScanCard } from "@/features/scanner/lib/batch-scan";
import { useTheme } from "@/hooks/use-theme";
import { CARD_ASPECT_RATIO } from "@/lib/constants/collections";
import { BATCH_SCAN_THUMBNAIL_WIDTH, NOT_FOIL_OPTION_VALUE } from "@/lib/constants/scanner";
import { CARD_THUMBNAIL_RADIUS, SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import { CHECKBOX_INDICATOR_SIZE, MIN_TOUCH_TARGET } from "@/lib/constants/ui";
import type { BatchScanRowProps } from "@/lib/interfaces/scanner";
import { absoluteUrl } from "@/lib/url";

export function BatchScanRow({
  index,
  card,
  isRemoveMode,
  gameKey,
  gameFoilTypes,
  onToggleIncluded,
  onCorrect,
  onChangeFoilType,
}: BatchScanRowProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const matchedCard = card.correctedCard ?? card.outcome?.card ?? null;
  const isWorking = card.status === "pending" || card.status === "identifying";
  const thumbnail = absoluteUrl(card.outcome?.capturedImageUrl);
  const title = isWorking
    ? t("batchScan.identifying")
    : card.status === "failed"
      ? t("batchScan.failed")
      : (matchedCard?.name ?? t("batchScan.noMatch"));
  const subtitle = matchedCard
    ? [matchedCard.setName, matchedCard.collectorNumber ? `#${matchedCard.collectorNumber}` : null].filter(Boolean).join(" · ")
    : null;
  const statusPillLabel = card.correctedCard
    ? t("batchScan.corrected")
    : !isWorking && card.outcome?.matched?.lowConfidenceMatch
      ? t("batchScan.lowConfidence")
      : null;
  const rowAccessibilityLabel = [`${index + 1}. ${title}`, subtitle, statusPillLabel].filter(Boolean).join(", ");
  const canInclude = canIncludeBatchScanCard(card, isRemoveMode);
  const hasFoilSupport =
    gameFoilTypes.length > 0 || !!matchedCard?.foilTypes?.length || !!matchedCard?.foilOnlyFoilType;
  const primaryFoilType = matchedCard
    ? (matchedCard.foilOnlyFoilType ?? detectedFoilFamily(matchedCard, gameFoilTypes, gameKey))
    : null;

  return (
    <View style={{ paddingHorizontal: SCREEN_GUTTER, paddingVertical: SPACING.sm, gap: SPACING.sm }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.md }}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={t(isRemoveMode ? "batchScan.removeCard" : "batchScan.includeCard", { number: index + 1 })}
          accessibilityState={{ checked: card.included && canInclude, disabled: !canInclude }}
          disabled={!canInclude}
          onPress={onToggleIncluded}
          hitSlop={(MIN_TOUCH_TARGET - CHECKBOX_INDICATOR_SIZE) / 2}
        >
          <CheckboxIndicator checked={card.included && canInclude} disabled={!canInclude} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={rowAccessibilityLabel}
          accessibilityHint={onCorrect ? t("batchScan.correctHint") : undefined}
          disabled={isWorking || !onCorrect}
          onPress={onCorrect}
          style={({ pressed }) => ({ flex: 1, flexDirection: "row", alignItems: "center", gap: SPACING.md, opacity: pressed ? 0.7 : 1 })}
        >
          <AppText size="sm" weight="semibold" tone="secondary" style={{ width: 20, textAlign: "center" }}>
            {index + 1}
          </AppText>
          <View
            style={{
              width: BATCH_SCAN_THUMBNAIL_WIDTH,
              aspectRatio: CARD_ASPECT_RATIO,
              borderRadius: CARD_THUMBNAIL_RADIUS,
              overflow: "hidden",
              backgroundColor: colors.muted,
            }}
          >
            {thumbnail ? <ScanPhoto imageUrl={thumbnail} /> : null}
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            {isWorking ? (
              <Skeleton width="60%" height={14} />
            ) : (
              <AppText weight="medium" numberOfLines={1}>
                {title}
              </AppText>
            )}
            {subtitle ? (
              <AppText size="xs" tone="secondary" numberOfLines={1}>
                {subtitle}
              </AppText>
            ) : null}
            {statusPillLabel ? (
              <Pill
                tone={card.correctedCard ? "success" : "warning"}
                icon={card.correctedCard ? "check" : undefined}
                label={statusPillLabel}
              />
            ) : null}
          </View>
          {isWorking ? null : <Icon name="edit" size={16} color={colors.foregroundSecondary} />}
        </Pressable>
      </View>
      {!isRemoveMode && !isWorking && matchedCard && hasFoilSupport && primaryFoilType && comesInFoilAndPlain(matchedCard) ? (
        <SegmentedControl
          options={[
            { value: NOT_FOIL_OPTION_VALUE, label: t("batchScan.nonFoil") },
            { value: primaryFoilType, label: primaryFoilType },
          ]}
          value={card.foilType ? primaryFoilType : NOT_FOIL_OPTION_VALUE}
          onChange={(value) => onChangeFoilType(value === NOT_FOIL_OPTION_VALUE ? null : value)}
        />
      ) : null}
    </View>
  );
}
