import { EventsDayButton } from "@/features/org-events/components/events-day-button";
import { EventsMonth } from "@/features/org-events/components/events-month";
import type { PublicEventsMonthProps } from "@/lib/interfaces/org-events";
import { cn } from "@/lib/utils";

export function PublicEventsMonth({
  occurrences,
  selectedDay,
  onSelectDay,
  today,
  ...monthProps
}: PublicEventsMonthProps) {
  return (
    <EventsMonth
      {...monthProps}
      today={today}
      renderDay={(day) => {
        const count = occurrences.filter((occurrence) => occurrence.day === day).length;
        const isSelected = day === selectedDay;
        return count > 0 ? (
          <EventsDayButton
            day={day}
            count={count}
            isToday={day === today}
            isSelected={isSelected}
            onPress={() => onSelectDay(isSelected ? null : day)}
          />
        ) : (
          <span
            className={cn(
              "mx-auto flex size-10 items-center justify-center rounded-full text-sm text-foreground/70 tabular-nums",
              day === today && "ring-1 ring-foreground/70",
            )}
          >
            {Number(day.slice(8))}
          </span>
        );
      }}
    />
  );
}
