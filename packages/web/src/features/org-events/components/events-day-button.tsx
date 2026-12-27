import { formatEventDay } from "@/features/org-events/lib/event-format";
import type { EventsDayButtonProps } from "@/lib/interfaces/org-events";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export function EventsDayButton({ day, count, isToday, isSelected, onPress }: EventsDayButtonProps) {
  const { t, i18n } = useTranslation("org-profile");
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      aria-label={t("public.eventsOnDay", {
        count,
        day: formatEventDay(day, i18n.language, { dateStyle: "full" }),
      })}
      onClick={onPress}
      className={cn(
        "relative mx-auto flex size-10 cursor-pointer items-center justify-center rounded-full text-sm tabular-nums outline-none transition-colors hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none",
        count > 0 && "bg-foreground/6 font-semibold",
        isToday && "ring-1 ring-foreground/70",
        isSelected && "bg-primary text-primary-foreground hover:bg-primary",
      )}
    >
      {Number(day.slice(8))}
      {count > 0 && (
        <span
          aria-hidden
          className={cn(
            "absolute bottom-1 size-1 rounded-full bg-primary",
            isSelected && "bg-primary-foreground",
          )}
        />
      )}
    </button>
  );
}
