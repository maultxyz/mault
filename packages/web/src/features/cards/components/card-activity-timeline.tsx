import { useConditionGrades } from "@/hooks/use-condition-scale";
import { useMemo } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  LANGUAGE_LABELS,
  PRICE_SOURCE_FIELDS,
  cardActivityActorMessage,
  cardActivityMessage,
  formatPriceInCurrency,
  uniqueCardActivityEvents,
  type CardActivityFormatters,
} from "@magic-vault/shared";
import { IconArrowLeft, IconLoader2, IconRefresh } from "@tabler/icons-react";
import { EmptyState } from "@/components/empty-state";
import { IconBadge } from "@/components/icon-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cardActivityQueryOptions } from "@/features/cards/api/card-activity";
import { usePriceSource } from "@/hooks/use-price-source";
import {
  CARD_ACTIVITY_EVENT_ICONS,
  CARD_ACTIVITY_SKELETON_ROWS,
} from "@/lib/constants/card-activity";
import { formatDateTime } from "@/lib/format";
import type { CardActivityTimelineProps } from "@/lib/interfaces/cards";

export function CardActivityTimeline({
  collectionGuid,
  scanId,
  onBack,
}: CardActivityTimelineProps) {
  const { t } = useTranslation("cards");
  const { source } = usePriceSource();
  const conditionGrades = useConditionGrades();
  const activity = useInfiniteQuery(cardActivityQueryOptions(collectionGuid, scanId));
  const formatters = useMemo<CardActivityFormatters>(
    () => ({
      price: (amount, currency) =>
        formatPriceInCurrency(
          amount,
          currency ?? PRICE_SOURCE_FIELDS[source].currency,
        ),
      condition: conditionGrades.activityLabel,
      language: (language) => LANGUAGE_LABELS[language] ?? language,
      finish: (finish) =>
        finish === null ? t("foilNone") : finish === "foil" ? t("foil") : finish,
      stamp: (stamp) => stamp ?? t("stampNone"),
    }),
    [t, source, conditionGrades],
  );
  const events = uniqueCardActivityEvents(activity.data?.pages ?? []);

  return (
    <section
      aria-labelledby="card-activity-heading"
      className="flex flex-col gap-4 md:gap-3"
    >
      <div className="flex items-center gap-1.5">
        <Button
          size="icon"
          variant="ghost"
          onClick={onBack}
          aria-label={t("cardActivity.backToDetails")}
        >
          <IconArrowLeft />
        </Button>
        <h2 id="card-activity-heading" className="flex-1 text-sm font-medium">
          {t("cardActivity.title")}
        </h2>
        <Button
          size="icon"
          variant="ghost"
          onClick={() => void activity.refetch()}
          disabled={activity.isFetching}
          aria-label={t("cardActivity.refresh")}
        >
          <IconRefresh
            className={activity.isFetching ? "animate-spin motion-reduce:animate-none" : undefined}
          />
        </Button>
      </div>
      {activity.isPending ? (
        <div
          role="status"
          aria-label={t("cardActivity.loading")}
          className="flex flex-col gap-4"
        >
          {Array.from({ length: CARD_ACTIVITY_SKELETON_ROWS }, (_, index) => (
            <div key={index} aria-hidden className="flex items-start gap-3">
              <Skeleton className="size-8 shrink-0 rounded-full md:size-7" />
              <div className="flex flex-1 flex-col gap-1.5 pt-1">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : activity.isError ? (
        <p role="alert" className="text-sm text-foreground/70">
          {t("cardActivity.loadFailed")}
        </p>
      ) : events.length === 0 ? (
        <EmptyState title={t("cardActivity.empty")} />
      ) : (
        <ol className="flex flex-col">
          {events.map((event, index) => {
            const EventIcon = CARD_ACTIVITY_EVENT_ICONS[event.type];
            const message = cardActivityMessage(event, formatters);
            const actor = cardActivityActorMessage(event);
            const isLast = index === events.length - 1;
            return (
              <li
                key={event.id}
                className="relative flex items-start gap-3 pb-5 last:pb-0 md:pb-4"
              >
                {!isLast && (
                  <span
                    aria-hidden
                    className="absolute top-8 bottom-0 left-4 w-px -translate-x-1/2 bg-border md:top-7 md:left-3.5"
                  />
                )}
                <IconBadge aria-hidden size="compact" tone="neutral">
                  <EventIcon className="size-4" />
                </IconBadge>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5 pt-1 md:pt-0.5">
                  <p className="text-sm font-medium">
                    {t(`cardActivity.events.${message.key}`, message.values)}
                  </p>
                  <p className="text-xs text-foreground/70">
                    {t(`cardActivity.actors.${actor.key}`, actor.values)}
                    {", "}
                    <time dateTime={event.occurredAt}>
                      {formatDateTime(event.occurredAt)}
                    </time>
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {activity.hasNextPage && (
        <Button
          variant="outline"
          className="self-center"
          onClick={() => void activity.fetchNextPage()}
          disabled={activity.isFetchingNextPage}
        >
          {activity.isFetchingNextPage && (
            <IconLoader2 className="animate-spin motion-reduce:animate-none" />
          )}
          {t("cardActivity.loadMore")}
        </Button>
      )}
    </section>
  );
}
