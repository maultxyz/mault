import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, Alert } from "react-native";
import { DAYS_PER_WEEK, ORG_EVENTS_MAX, formatOrgEventDateRange, formatOrgEventTimeRange, isOrgEventOccurrenceOver, orgEventOccurrences, type OrgEvent } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { deleteOrgEvent, orgEventsQueryOptions } from "@/features/org-events/api/org-events";
import { OrgEventsCalendar } from "@/features/org-events/components/org-events-calendar";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { useActiveOrgId } from "@/hooks/use-org";
import { ORG_EVENTS_DAY_SIZE, ORG_EVENT_PATHNAME } from "@/lib/constants/org-events";
import { isoDayFromDate, localDateFromIsoDay } from "@/lib/dates";
import { errorMessageWithReason } from "@/lib/error-reason";
import type { OrgEventsSettingsProps } from "@/lib/interfaces/org-events";

export function OrgEventsSettings({ canEdit, isProfilePublished }: OrgEventsSettingsProps) {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const eventsOptions = orgEventsQueryOptions(useActiveOrgId(), true);
  const events = useQuery(eventsOptions);
  const [now] = useState(() => new Date());
  const today = isoDayFromDate(now);
  const [selectedDay, setSelectedDay] = useState(today);
  const selectedOccurrences = orgEventOccurrences(events.data ?? [], selectedDay, selectedDay);
  const remove = useMutation({
    mutationFn: (event: OrgEvent) => deleteOrgEvent(event.guid),
    onSuccess: (saved) => {
      queryClient.setQueryData(eventsOptions.queryKey, saved);
      AccessibilityInfo.announceForAccessibility(t("settings.orgEvents.deleted"));
    },
  });

  const confirmDelete = (event: OrgEvent) =>
    Alert.alert(t("settings.orgEvents.deleteTitle"), t("settings.orgEvents.deleteDescription", { name: event.title }), [
      { text: t("settings.orgEvents.cancel"), style: "cancel" },
      { text: t("settings.orgEvents.delete"), style: "destructive", onPress: () => remove.mutate(event) },
    ]);

  const summaryOf = (event: OrgEvent, isFinished: boolean) =>
    [
      isFinished ? t("settings.orgEvents.finished") : null,
      t(`settings.orgEvents.kinds.${event.kind}`),
      formatOrgEventDateRange(event, i18n.language),
      formatOrgEventTimeRange(event, i18n.language) ?? t("settings.orgEvents.allDay"),
      event.repeats === "none" ? null : t(`settings.orgEvents.repeats.${event.repeats}`),
      event.details.format,
      event.details.entryFee,
      event.details.booth,
      event.location,
    ]
      .filter(Boolean)
      .join(" · ");

  return (
    <SettingsSection title={t("settings.orgEvents.heading")} description={t(canEdit ? "settings.orgEvents.calendarDescription" : "settings.orgEvents.description")}>
      {isProfilePublished ? null : <Callout tone="info" title={t("settings.orgEvents.notPublished")} />}
      {remove.isError ? (
        <Callout tone="destructive" title={errorMessageWithReason(t("settings.orgEvents.deleteFailed"), remove.error, t)} />
      ) : null}
      {events.isError && !events.data ? (
        <QueryErrorState
          title={t("settings.orgEvents.loadFailed")}
          error={events.error}
          isRetrying={events.isFetching}
          onRetry={() => void events.refetch()}
        />
      ) : !events.data ? (
        <Skeleton height={ORG_EVENTS_DAY_SIZE * (DAYS_PER_WEEK + 1)} />
      ) : (
        <>
          <OrgEventsCalendar events={events.data} today={today} selectedDay={selectedDay} onSelectDay={setSelectedDay} />
          <AppText weight="semibold" accessibilityLiveRegion="polite">
            {localDateFromIsoDay(selectedDay).toLocaleDateString(i18n.language, { weekday: "long", month: "long", day: "numeric" })}
          </AppText>
          {selectedOccurrences.length === 0 ? (
            <AppText size="sm" tone="secondary">
              {t("settings.orgEvents.noneOnDay")}
            </AppText>
          ) : null}
          {selectedOccurrences.length > 0 || canEdit ? (
            <ListGroup>
              {selectedOccurrences.map(({ event, day }) => (
                <ListRow
                  key={event.guid}
                  icon="calendar"
                  title={event.title}
                  subtitle={summaryOf(event, isOrgEventOccurrenceOver({ event, day }, now))}
                  subtitleNumberOfLines={3}
                  disabled={remove.isPending && remove.variables?.guid === event.guid}
                  onPress={
                    canEdit
                      ? () => router.push({ pathname: ORG_EVENT_PATHNAME, params: { guid: event.guid } })
                      : undefined
                  }
                  onLongPress={canEdit ? () => confirmDelete(event) : undefined}
                  longPressLabel={canEdit ? t("settings.orgEvents.delete") : undefined}
                  swipeDestructiveAction={
                    canEdit
                      ? { label: t("settings.orgEvents.delete"), onPress: () => confirmDelete(event) }
                      : undefined
                  }
                />
              ))}
              {canEdit ? (
                <ListRow
                  icon="plus"
                  title={t("settings.orgEvents.add")}
                  disabled={events.data.length >= ORG_EVENTS_MAX}
                  onPress={() => router.push({ pathname: ORG_EVENT_PATHNAME, params: { day: selectedDay } })}
                />
              ) : null}
            </ListGroup>
          ) : null}
        </>
      )}
    </SettingsSection>
  );
}
