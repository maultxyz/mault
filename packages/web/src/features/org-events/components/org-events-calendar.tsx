import { Button } from "@/components/ui/button";
import { EventsDayButton } from "@/features/org-events/components/events-day-button";
import { EventsMonth } from "@/features/org-events/components/events-month";
import { OrgEventRow } from "@/features/org-events/components/org-event-row";
import { OrgEventsDayCell } from "@/features/org-events/components/org-events-day-cell";
import { formatEventDay } from "@/features/org-events/lib/event-format";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { OrgEventsCalendarProps } from "@/lib/interfaces/org-events";
import {
  addCalendarMonths,
  deviceTimeZone,
  isOrgEventOccurrenceOver,
  orgEventOccurrences,
  timeZoneClock,
} from "@magic-vault/shared";
import { IconPlus } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function OrgEventsCalendar({
  events,
  canEdit,
  canAdd,
  onAdd,
  onEdit,
  onDelete,
}: OrgEventsCalendarProps) {
  const { t, i18n } = useTranslation("org-profile");
  const isMobile = useIsMobile();
  const [now] = useState(() => new Date());
  const today = timeZoneClock(deviceTimeZone(), now).day;
  const [selectedDay, setSelectedDay] = useState(today);
  const month = selectedDay.slice(0, 7);
  const occurrencesOn = (day: string) => orgEventOccurrences(events, day, day);
  const monthProps = {
    month,
    today,
    onMonthChange: (monthsToAdd: number) => {
      const nextMonth = addCalendarMonths(month, monthsToAdd);
      setSelectedDay(today.startsWith(nextMonth) ? today : `${nextMonth}-01`);
    },
    toolbar: (
      <Button type="button" variant="outline" onClick={() => setSelectedDay(today)}>
        {t("events.today")}
      </Button>
    ),
  };

  if (!isMobile) {
    return (
      <EventsMonth
        {...monthProps}
        cellClassName="h-px border border-border p-0 text-left align-top empty:bg-foreground/2"
        renderDay={(day) => (
          <OrgEventsDayCell
            day={day}
            isToday={day === today}
            now={now}
            occurrences={occurrencesOn(day)}
            canEdit={canEdit}
            onAdd={onAdd}
            onEdit={onEdit}
          />
        )}
      />
    );
  }

  const selectedOccurrences = occurrencesOn(selectedDay);
  return (
    <div className="flex flex-col gap-4">
      <EventsMonth
        {...monthProps}
        renderDay={(day) => (
          <EventsDayButton
            day={day}
            count={occurrencesOn(day).length}
            isToday={day === today}
            isSelected={day === selectedDay}
            onPress={() => setSelectedDay(day)}
          />
        )}
      />
      <div className="flex flex-col gap-2 border-t pt-4">
        <p role="status" className="text-sm font-semibold">
          {formatEventDay(selectedDay, i18n.language, {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </p>
        {selectedOccurrences.length === 0 ? (
          <p className="text-sm text-foreground/70">{t("events.noneOnDay")}</p>
        ) : (
          <ul className="-mx-3 flex flex-col divide-y divide-border">
            {selectedOccurrences.map((occurrence) => (
              <OrgEventRow
                key={occurrence.event.guid}
                event={occurrence.event}
                canEdit={canEdit}
                isFinished={isOrgEventOccurrenceOver(occurrence, now)}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </ul>
        )}
        {canEdit && (
          <Button variant="outline" disabled={!canAdd} onClick={() => onAdd(selectedDay)}>
            <IconPlus />
            {t("events.add")}
          </Button>
        )}
      </div>
    </div>
  );
}
