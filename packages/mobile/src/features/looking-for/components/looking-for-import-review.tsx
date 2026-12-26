import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { lookingForCardKey, lookingForCardSubtitle } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { TradeCardRow } from "@/features/trade-offers/components/trade-card-row";
import { LOOKING_FOR_SKELETON_ROWS } from "@/lib/constants/looking-for";
import { SPACING } from "@/lib/constants/theme";
import type { LookingForImportReviewProps } from "@/lib/interfaces/looking-for";

export function LookingForImportReview({ preview }: LookingForImportReviewProps) {
  const { t } = useTranslation();
  if (preview.isError) {
    return (
      <QueryErrorState
        title={t("lookingFor.import.previewFailed")}
        error={preview.error}
        onRetry={() => void preview.refetch()}
        isRetrying={preview.isFetching}
      />
    );
  }
  if (!preview.data) return <ListSkeleton rows={LOOKING_FOR_SKELETON_ROWS} leading="thumbnail" hasSubtitle />;
  const { newCardCount, alreadyListedCount, unmatchedRowCount, unmatchedRows, newCards } = preview.data;
  const hiddenCardCount = newCardCount - newCards.length;

  return (
    <>
      <View accessibilityLiveRegion="polite" style={{ gap: SPACING.xs }}>
        <AppText weight="semibold">{t("lookingFor.import.ready", { count: newCardCount })}</AppText>
        {alreadyListedCount > 0 ? (
          <AppText size="sm" tone="secondary">
            {t("lookingFor.import.alreadyListed", { count: alreadyListedCount })}
          </AppText>
        ) : null}
      </View>
      {unmatchedRowCount > 0 ? (
        <>
          <Callout tone="warning" title={t("lookingFor.import.unmatchedTitle", { count: unmatchedRowCount })} />
          <ListGroup>
            {unmatchedRows.map((row) => (
              <ListRow
                key={row.lineNumber}
                title={row.name}
                subtitle={[row.setCode, row.collectorNumber].filter(Boolean).join(" · ") || undefined}
              />
            ))}
          </ListGroup>
        </>
      ) : null}
      {newCards.length > 0 ? (
        <ListGroup>
          {newCards.map((card) => (
            <TradeCardRow
              key={lookingForCardKey(card)}
              name={card.name}
              subtitle={lookingForCardSubtitle(card)}
              imageUrl={card.imageUrl}
            />
          ))}
        </ListGroup>
      ) : null}
      {hiddenCardCount > 0 ? (
        <AppText size="sm" tone="secondary">
          {t("lookingFor.import.moreCards", { count: hiddenCardCount })}
        </AppText>
      ) : null}
    </>
  );
}
