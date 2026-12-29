import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import {
  formatCompletionPercent,
  MISSING_PRICE_TEXT,
  rarityHexColor,
  rarityLabel,
  type SetRarityCompletion,
} from "@magic-vault/shared";
import { CardThumbnail } from "@/components/cards/card-thumbnail";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress-bar";
import { StatTile } from "@/components/ui/stat-tile";
import { Surface } from "@/components/ui/surface";
import { useTheme } from "@/hooks/use-theme";
import { usePricing } from "@/hooks/use-pricing";
import { SET_MISSING_CARD_THUMBNAIL_WIDTH } from "@/lib/constants/set-completion";
import { RADIUS, SPACING } from "@/lib/constants/theme";
import { MIN_TOUCH_TARGET, PRESSED_OPACITY, STAT_TILE_DOT_SIZE } from "@/lib/constants/ui";
import type { SetCardStatsPanelProps } from "@/lib/interfaces/set-completion";
import { absoluteUrl } from "@/lib/url";

export function SetCardStatsPanel({ stats, gameKey, onShowMissing, onOpenCard }: SetCardStatsPanelProps) {
  const { t, i18n } = useTranslation();
  const colors = useTheme();
  const { format } = usePricing();
  const isComplete = stats.missingCount === 0;
  const [showsDetails, setShowsDetails] = useState(false);
  const notes = [
    ...(stats.totalPrice > 0 ? [`${t("setCompletion.stats.wholeSet")}: ${format(stats.totalPrice)}`] : []),
    `${t("setCompletion.stats.extraCopies")}: ${stats.extraCopyCount}`,
    ...(stats.unpricedMissingCount > 0
      ? [t("setCompletion.stats.unpriced", { count: stats.unpricedMissingCount })]
      : []),
  ];

  const rarityRow = ({ rarity, ownedCount, cardCount, missingPrice }: SetRarityCompletion) => {
    const isRarityComplete = ownedCount === cardCount;
    const canShowMissing = !isRarityComplete && !!rarity;
    const name = rarity ? rarityLabel(rarity) : t("setCompletion.noRarity");
    const progress = t("setCompletion.progress", { owned: ownedCount, total: cardCount });
    const remaining = isRarityComplete
      ? t("setCompletion.status.complete")
      : missingPrice > 0
        ? t("setCompletion.stats.toFinish", { price: format(missingPrice) })
        : null;
    return (
      <Pressable
        key={rarity}
        accessible
        accessibilityRole={canShowMissing ? "button" : undefined}
        accessibilityLabel={[name, progress, remaining].filter(Boolean).join(", ")}
        accessibilityHint={canShowMissing ? t("setCompletion.stats.showMissing") : undefined}
        disabled={!canShowMissing}
        onPress={() => onShowMissing(rarity)}
        style={({ pressed }) => ({
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
          gap: SPACING.xs,
          opacity: pressed ? PRESSED_OPACITY : 1,
        })}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
          <View
            style={{
              width: STAT_TILE_DOT_SIZE,
              height: STAT_TILE_DOT_SIZE,
              borderRadius: RADIUS.full,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: rarityHexColor(rarity, gameKey),
            }}
          />
          <AppText size="sm" weight="medium" numberOfLines={1} style={{ flexShrink: 1 }}>
            {name}
          </AppText>
          <AppText size="xs" tone="secondary">
            {progress}
          </AppText>
          <View style={{ flex: 1, alignItems: "flex-end" }}>
            {remaining ? (
              <AppText size="xs" tone="secondary" numberOfLines={1}>
                {remaining}
              </AppText>
            ) : null}
          </View>
        </View>
        <View style={{ flexDirection: "row" }}>
          <ProgressBar fraction={ownedCount / cardCount} />
        </View>
      </Pressable>
    );
  };

  return (
    <Surface padded={false}>
      <View style={{ paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, gap: SPACING.xs }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
          <View
            accessible
            style={{ flex: 1, flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: SPACING.sm }}
          >
            <AppText size="lg" heading weight="semibold">
              {t("setCompletion.percent", { percent: formatCompletionPercent(stats.percent, i18n.language) })}
            </AppText>
            <AppText size="xs" tone="secondary">
              {t("setCompletion.cardsProgress", { owned: stats.ownedCount, total: stats.cardCount })}
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("setCompletion.stats.details")}
            accessibilityState={{ expanded: showsDetails }}
            onPress={() => setShowsDetails((shown) => !shown)}
            style={({ pressed }) => ({
              minHeight: MIN_TOUCH_TARGET,
              flexDirection: "row",
              alignItems: "center",
              gap: SPACING.xs,
              opacity: pressed ? PRESSED_OPACITY : 1,
            })}
          >
            <AppText size="sm" weight="medium">
              {t("setCompletion.stats.details")}
            </AppText>
            <Icon name={showsDetails ? "collapse" : "expand"} size={16} color={colors.foregroundSecondary} />
          </Pressable>
        </View>
        <View style={{ flexDirection: "row" }}>
          <ProgressBar fraction={stats.cardCount > 0 ? stats.ownedCount / stats.cardCount : 0} />
        </View>
        <View style={{ flexDirection: "row", marginHorizontal: -SPACING.sm }}>
          <StatTile
            label={t("setCompletion.ownership.missing")}
            value={String(stats.missingCount)}
            onPress={isComplete ? undefined : () => onShowMissing()}
            isCompact
          />
          <StatTile
            label={t("setCompletion.stats.cost")}
            value={
              stats.missingPrice === null
                ? MISSING_PRICE_TEXT
                : `${format(stats.missingPrice)}${stats.unpricedMissingCount > 0 ? "+" : ""}`
            }
            isCompact
          />
          <StatTile
            label={t("setCompletion.stats.ownedValue")}
            value={stats.totalPrice > 0 ? format(stats.ownedPrice) : MISSING_PRICE_TEXT}
            isCompact
          />
        </View>
        {showsDetails ? (
          <View style={{ gap: SPACING.md, paddingBottom: SPACING.xs }}>
            <AppText size="xs" tone="secondary">
              {notes.join(" · ")}
            </AppText>
            {stats.rarities.length > 1 ? (
              <View style={{ gap: SPACING.xs }}>
                <AppText weight="semibold" accessibilityRole="header">
                  {t("setCompletion.byRarity")}
                </AppText>
                {stats.rarities.map(rarityRow)}
              </View>
            ) : null}
            {stats.mostValuableMissing.length > 0 ? (
              <View style={{ gap: SPACING.xs }}>
                <AppText weight="semibold" accessibilityRole="header">
                  {t("setCompletion.stats.mostValuableMissing")}
                </AppText>
                {stats.mostValuableMissing.map(({ cardId, name, collectorNumber, imageSmall, marketPrice, copies }) => {
                  const needed =
                    stats.copiesPerCard > 1
                      ? t("setCompletion.stats.copiesNeeded", { count: stats.copiesPerCard - copies })
                      : null;
                  const number = collectorNumber ? `#${collectorNumber}` : null;
                  const price = marketPrice === null ? MISSING_PRICE_TEXT : format(marketPrice);
                  return (
                    <Pressable
                      key={cardId}
                      accessibilityRole="button"
                      accessibilityLabel={[name, number, needed, price].filter(Boolean).join(", ")}
                      onPress={() => onOpenCard(cardId)}
                      style={({ pressed }) => ({
                        minHeight: MIN_TOUCH_TARGET,
                        flexDirection: "row",
                        alignItems: "center",
                        gap: SPACING.sm,
                        opacity: pressed ? PRESSED_OPACITY : 1,
                      })}
                    >
                      <CardThumbnail imageUrl={absoluteUrl(imageSmall)} width={SET_MISSING_CARD_THUMBNAIL_WIDTH} />
                      <AppText size="sm" weight="medium" numberOfLines={1} style={{ flexShrink: 1 }}>
                        {name}
                      </AppText>
                      {number ? (
                        <AppText size="xs" tone="secondary">
                          {number}
                        </AppText>
                      ) : null}
                      {needed ? (
                        <AppText size="xs" tone="secondary">
                          {needed}
                        </AppText>
                      ) : null}
                      <View style={{ flex: 1, alignItems: "flex-end" }}>
                        <AppText size="sm" weight="medium">
                          {price}
                        </AppText>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    </Surface>
  );
}
