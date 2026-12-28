import {
  cardActivityActorMessage,
  cardActivityMessage,
  formatPriceInCurrency,
  LANGUAGE_LABELS,
  PRICE_SOURCE_FIELDS,
  uniqueCardActivityEvents,
  type CardActivityFormatters,
} from "@magic-vault/shared";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { IconBadge } from "@/components/ui/icon-badge";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Surface } from "@/components/ui/surface";
import { cardActivityQueryOptions } from "@/features/cards/api/card-activity";
import { usePricing } from "@/hooks/use-pricing";
import { useConditionGrades } from "@/hooks/use-condition-grades";
import { useTheme } from "@/hooks/use-theme";
import {
  CARD_ACTIVITY_EVENT_ICONS,
  CARD_ACTIVITY_SKELETON_ROWS,
  CARD_ACTIVITY_TIMELINE_ROW_GAP,
} from "@/lib/constants/card-activity";
import { SPACING } from "@/lib/constants/theme";
import { LIST_ROW_ICON_SIZE } from "@/lib/constants/ui";
import { formatDateTime } from "@/lib/dates";
import type { CardActivityTimelineProps } from "@/lib/interfaces/cards";

export function CardActivityTimeline({ collectionGuid, scanId }: CardActivityTimelineProps) {
  const { t, i18n } = useTranslation();
  const colors = useTheme();
  const { source } = usePricing();
  const conditionGrades = useConditionGrades();
  const activity = useInfiniteQuery(cardActivityQueryOptions(collectionGuid, scanId));
  const formatters = useMemo<CardActivityFormatters>(
    () => ({
      price: (amount, currency) => formatPriceInCurrency(amount, currency ?? PRICE_SOURCE_FIELDS[source].currency),
      condition: conditionGrades.activityLabel,
      language: (language) => LANGUAGE_LABELS[language] ?? language,
      finish: (finish) => (finish === null ? t("cardDetail.foilNone") : finish === "foil" ? t("cardDetail.foil") : finish),
      stamp: (stamp) => stamp ?? t("cardDetail.stampNone"),
    }),
    [t, source],
  );

  if (activity.isPending) {
    return <ListSkeleton rows={CARD_ACTIVITY_SKELETON_ROWS} hasSubtitle hasTrailing={false} />;
  }
  if (activity.isError) {
    return (
      <QueryErrorState
        title={t("cardActivity.loadFailed")}
        error={activity.error}
        onRetry={() => void activity.refetch()}
        isRetrying={activity.isRefetching}
      />
    );
  }
  const events = uniqueCardActivityEvents(activity.data?.pages ?? []);
  if (events.length === 0) {
    return (
      <Surface>
        <AppText size="sm" tone="secondary">
          {t("cardActivity.empty")}
        </AppText>
      </Surface>
    );
  }
  return (
    <View style={{ gap: SPACING.md }}>
      <Surface>
        {events.map((event, index) => {
          const message = cardActivityMessage(event, formatters);
          const actor = cardActivityActorMessage(event);
          const isLast = index === events.length - 1;
          return (
            <View key={event.id} accessible style={{ flexDirection: "row", gap: SPACING.md }}>
              <View style={{ alignItems: "center", width: LIST_ROW_ICON_SIZE }}>
                <IconBadge name={CARD_ACTIVITY_EVENT_ICONS[event.type]} size={LIST_ROW_ICON_SIZE} />
                {isLast ? null : <View style={{ flex: 1, width: 1, backgroundColor: colors.border }} />}
              </View>
              <View
                style={{
                  flex: 1,
                  minWidth: 0,
                  gap: 2,
                  paddingTop: SPACING.xs,
                  paddingBottom: isLast ? 0 : CARD_ACTIVITY_TIMELINE_ROW_GAP,
                }}
              >
                <AppText weight="medium">{t(`cardActivity.events.${message.key}`, message.values)}</AppText>
                <AppText size="xs" tone="secondary">
                  {`${t(`cardActivity.actors.${actor.key}`, actor.values)}, ${formatDateTime(event.occurredAt, i18n.language)}`}
                </AppText>
              </View>
            </View>
          );
        })}
      </Surface>
      {activity.hasNextPage ? (
        <Button
          label={t("cardActivity.loadMore")}
          variant="secondary"
          loading={activity.isFetchingNextPage}
          onPress={() => void activity.fetchNextPage()}
        />
      ) : null}
    </View>
  );
}
