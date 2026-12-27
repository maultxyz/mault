import { Button } from "@/components/ui/button";
import { formatEventDay, weekStartDay } from "@/features/org-events/lib/event-format";
import { PUBLIC_EVENTS_ANY_SUNDAY } from "@/lib/constants/org-events";
import type { EventsMonthProps } from "@/lib/interfaces/org-events";
import { cn } from "@/lib/utils";
import { DAYS_PER_WEEK, addCalendarDays, calendarMonthWeeks } from "@magic-vault/shared";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function EventsMonth({
  month,
  today,
  onMonthChange,
  canGoBack = true,
  canGoForward = true,
  toolbar,
  cellClassName,
  renderDay,
}: EventsMonthProps) {
  const { t, i18n } = useTranslation("org-profile");
  const monthLabelId = useId();
  const weekStart = weekStartDay(i18n.language);
  const weekdays = Array.from({ length: DAYS_PER_WEEK }, (_, index) =>
    addCalendarDays(PUBLIC_EVENTS_ANY_SUNDAY, weekStart + index),
  );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <p id={monthLabelId} aria-live="polite" className="pl-2 text-sm font-semibold">
          {formatEventDay(`${month}-01`, i18n.language, { month: "long", year: "numeric" })}
        </p>
        <div className="flex gap-1.5">
          {toolbar}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t("public.previousMonth")}
            disabled={!canGoBack}
            onClick={() => onMonthChange(-1)}
          >
            <IconChevronLeft />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t("public.nextMonth")}
            disabled={!canGoForward}
            onClick={() => onMonthChange(1)}
          >
            <IconChevronRight />
          </Button>
        </div>
      </div>
      <table
        aria-labelledby={monthLabelId}
        className="w-full table-fixed border-collapse"
      >
        <thead>
          <tr>
            {weekdays.map((day) => (
              <th
                key={day}
                scope="col"
                className="pb-1 text-center text-xs font-medium text-foreground/70"
              >
                <span aria-hidden>
                  {formatEventDay(day, i18n.language, { weekday: "short" })}
                </span>
                <span className="sr-only">
                  {formatEventDay(day, i18n.language, { weekday: "long" })}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {calendarMonthWeeks(month, weekStart).map((week, weekIndex) => (
            <tr key={weekIndex}>
              {week.map((day, dayIndex) => (
                <td
                  key={day ?? dayIndex}
                  aria-current={day === today ? "date" : undefined}
                  className={cn("p-0.5 text-center", cellClassName)}
                >
                  {day && renderDay(day)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
