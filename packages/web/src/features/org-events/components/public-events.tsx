import { Button } from "@/components/ui/button";
import { PublicEventItem } from "@/features/org-events/components/public-event-item";
import { PublicEventsMonth } from "@/features/org-events/components/public-events-month";
import { formatEventDay } from "@/features/org-events/lib/event-format";
import {
  PUBLIC_EVENTS_MONTHS_AHEAD,
  PUBLIC_EVENTS_UPCOMING_MAX,
  PUBLIC_EVENTS_UPCOMING_SHOWN,
} from "@/lib/constants/org-events";
import { ORG_PROFILE_PUBLIC_HEADING_CLASS } from "@/lib/constants/org-profile";
import type { PublicEventsProps } from "@/lib/interfaces/org-events";
import {
  addCalendarMonths,
  calendarMonthWeeks,
  deviceTimeZone,
  isOrgEventOccurrenceOver,
  orgEventOccurrences,
  timeZoneClock,
  upcomingOrgEventOccurrences,
} from "@magic-vault/shared";
import { useId, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

export function PublicEvents({ events }: PublicEventsProps) {
  const { t, i18n } = useTranslation("org-profile");
  const headingId = useId();
  const [now] = useState(() => new Date());
  const today = timeZoneClock(deviceTimeZone(), now).day;
  const currentMonth = today.slice(0, 7);
  const upcoming = useMemo(
    () => upcomingOrgEventOccurrences(events, now, PUBLIC_EVENTS_UPCOMING_MAX),
    [events, now],
  );
  const firstMonth = upcoming[0]?.day.slice(0, 7) ?? currentMonth;
  const [month, setMonth] = useState(firstMonth < currentMonth ? currentMonth : firstMonth);
  const [showsAllUpcoming, setShowsAllUpcoming] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const monthOccurrences = useMemo(() => {
    const days = calendarMonthWeeks(month, 0).flat().filter((day) => day !== null);
    return orgEventOccurrences(events, days[0], days[days.length - 1]).filter(
      (occurrence) => !isOrgEventOccurrenceOver(occurrence, now),
    );
  }, [events, month, now]);
  if (upcoming.length === 0) return null;

  const shown = selectedDay
    ? monthOccurrences.filter(({ day }) => day === selectedDay)
    : upcoming.slice(0, showsAllUpcoming ? undefined : PUBLIC_EVENTS_UPCOMING_SHOWN);

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 id={headingId} className={ORG_PROFILE_PUBLIC_HEADING_CLASS}>
        {t("public.eventsHeading")}
      </h2>
      <div className="grid rounded-card border bg-card shadow-xs max-md:divide-y md:grid-cols-[19rem_minmax(0,1fr)] md:divide-x">
        <div className="p-3">
          <div className="md:sticky md:top-17">
            <PublicEventsMonth
              month={month}
              today={today}
              occurrences={monthOccurrences}
              selectedDay={selectedDay}
              onSelectDay={setSelectedDay}
              canGoBack={month > currentMonth}
              canGoForward={month < addCalendarMonths(currentMonth, PUBLIC_EVENTS_MONTHS_AHEAD)}
              onMonthChange={(monthsToAdd) => {
                setSelectedDay(null);
                setMonth((current) => addCalendarMonths(current, monthsToAdd));
              }}
            />
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-3 p-4">
          <div className="flex min-h-7 items-center justify-between gap-2 max-md:min-h-10">
            <p role="status" className="text-sm font-semibold">
              {selectedDay
                ? formatEventDay(selectedDay, i18n.language, {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })
                : t("public.eventsUpcoming")}
            </p>
            {selectedDay && (
              <Button type="button" variant="ghost" onClick={() => setSelectedDay(null)}>
                {t("public.eventsShowUpcoming")}
              </Button>
            )}
          </div>
          <ul className="flex flex-col divide-y divide-border">
            {shown.map((occurrence) => (
              <PublicEventItem
                key={`${occurrence.event.guid}-${occurrence.day}`}
                occurrence={occurrence}
              />
            ))}
          </ul>
          {!selectedDay && upcoming.length > PUBLIC_EVENTS_UPCOMING_SHOWN && (
            <Button
              type="button"
              variant="outline"
              aria-expanded={showsAllUpcoming}
              className="self-start"
              onClick={() => setShowsAllUpcoming((showsAll) => !showsAll)}
            >
              {t(showsAllUpcoming ? "public.eventsShowFewer" : "public.eventsShowMore")}
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
