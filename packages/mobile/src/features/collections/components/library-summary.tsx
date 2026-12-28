import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { Skeleton } from "@/components/ui/skeleton";
import { ValueChangeLine } from "@/features/collections/components/value-change-line";
import { LIBRARY_SUMMARY_SKELETON_WIDTHS } from "@/lib/constants/library";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import { LIST_ROW_MIN_HEIGHT } from "@/lib/constants/ui";
import type { LibrarySummaryProps } from "@/lib/interfaces/library";

export function LibrarySummary({
  totalValue,
  change,
  changeCaption,
  cardCount,
  scansToday,
  reviewCount,
  isLoading,
  onOpenReview,
}: LibrarySummaryProps) {
  const { t } = useTranslation();
  if (isLoading) {
    return (
      <ListGroup>
        <View style={{ gap: SPACING.xs, paddingHorizontal: SCREEN_GUTTER, paddingVertical: SPACING.sm, minHeight: LIST_ROW_MIN_HEIGHT }}>
          <Skeleton width={LIBRARY_SUMMARY_SKELETON_WIDTHS.value} height={22} />
          <Skeleton width={LIBRARY_SUMMARY_SKELETON_WIDTHS.detail} height={14} />
        </View>
      </ListGroup>
    );
  }
  const shownChange = change && change.direction !== "flat" ? change : null;
  const changeText = shownChange ? `${shownChange.change} (${shownChange.percent}) ${changeCaption}`.trim() : null;
  const details = [
    cardCount != null ? t("collection.cardsCount", { count: cardCount }) : null,
    scansToday ? t("library.summary.scannedToday", { count: scansToday }) : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <ListGroup>
      <View
        accessible
        accessibilityLabel={[totalValue, changeText, details].filter(Boolean).join(", ")}
        style={{ gap: 2, justifyContent: "center", paddingHorizontal: SCREEN_GUTTER, paddingVertical: SPACING.sm, minHeight: LIST_ROW_MIN_HEIGHT }}
      >
        <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", flexWrap: "wrap", columnGap: SPACING.md }}>
          {totalValue ? (
            <AppText size="lg" weight="semibold" numberOfLines={1}>
              {totalValue}
            </AppText>
          ) : null}
          {details ? (
            <AppText size="xs" tone="secondary" numberOfLines={1}>
              {details}
            </AppText>
          ) : null}
        </View>
        {shownChange ? <ValueChangeLine change={shownChange} caption={changeCaption} /> : null}
      </View>
      {reviewCount > 0 ? (
        <ListRow
          icon="help"
          title={t("home.review.title", { count: reviewCount })}
          accessibilityHint={t("home.review.open")}
          onPress={onOpenReview}
        />
      ) : null}
    </ListGroup>
  );
}
