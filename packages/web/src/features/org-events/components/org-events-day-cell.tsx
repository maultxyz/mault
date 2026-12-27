import { formatEventDay } from "@/features/org-events/lib/event-format";
import { ORG_EVENT_KIND_ICONS } from "@/lib/constants/org-event-kinds";
import type { OrgEventsDayCellProps } from "@/lib/interfaces/org-events";
import { cn } from "@/lib/utils";
import { formatOrgEventTimeRange, isOrgEventOccurrenceOver } from "@magic-vault/shared";
import { IconPlus } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function OrgEventsDayCell({
  day,
  isToday,
  now,
  occurrences,
  canEdit,
  onAdd,
  onEdit,
}: OrgEventsDayCellProps) {
  const { t, i18n } = useTranslation("org-profile");
  const dayNumber = (
    <span
      className={cn(
        "flex size-6 items-center justify-center rounded-full text-xs font-medium tabular-nums",
        isToday && "bg-primary text-primary-foreground",
      )}
    >
      {Number(day.slice(8))}
    </span>
  );

  return (
    <div className="group/day relative flex min-h-24 flex-col gap-1 p-1 lg:min-h-28">
      {canEdit ? (
        <button
          type="button"
          aria-label={t("events.addOnDay", {
            day: formatEventDay(day, i18n.language, { dateStyle: "full" }),
          })}
          onClick={() => onAdd(day)}
          className="absolute inset-0 flex cursor-pointer items-start justify-between p-1 outline-none transition-colors hover:bg-foreground/4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset motion-reduce:transition-none"
        >
          {dayNumber}
          <IconPlus
            aria-hidden
            className="m-1 size-4 opacity-0 group-focus-within/day:opacity-100 group-hover/day:opacity-100"
          />
        </button>
      ) : (
        <div className="absolute inset-0 p-1">{dayNumber}</div>
      )}
      <ul className="pointer-events-none relative mt-7 flex flex-col gap-1">
        {occurrences.map((occurrence) => {
          const { event } = occurrence;
          const KindIcon = ORG_EVENT_KIND_ICONS[event.kind];
          const isOver = isOrgEventOccurrenceOver(occurrence, now);
          const chipClassName = cn(
            "pointer-events-auto flex w-full flex-col rounded-md bg-primary/12 px-1.5 py-1 text-left dark:bg-primary/30",
            isOver && "bg-foreground/6 text-foreground/70 dark:bg-foreground/10",
          );
          const details = (
            <>
              <span className="flex items-center gap-1 text-xs font-medium">
                <KindIcon aria-hidden className="size-3.5 shrink-0" />
                <span className="sr-only">{t(`events.kinds.${event.kind}`)}</span>
                <span className="truncate">{event.title}</span>
              </span>
              <span className="truncate text-2xs text-foreground/70 tabular-nums">
                {formatOrgEventTimeRange(event, i18n.language) ?? t("events.allDay")}
              </span>
              {isOver && <span className="sr-only">{t("events.finished")}</span>}
            </>
          );
          return (
            <li key={event.guid} className="flex min-w-0">
              {canEdit ? (
                <button
                  type="button"
                  title={event.title}
                  onClick={() => onEdit(event)}
                  className={cn(
                    chipClassName,
                    "cursor-pointer outline-none transition-colors hover:bg-primary/20 dark:hover:bg-primary/40 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none",
                    isOver && "hover:bg-foreground/10 dark:hover:bg-foreground/15",
                  )}
                >
                  {details}
                </button>
              ) : (
                <div title={event.title} className={chipClassName}>
                  {details}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
