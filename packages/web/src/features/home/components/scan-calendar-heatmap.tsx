import { SCAN_CALENDAR_KEY_MOVES, SCAN_CALENDAR_LEVEL_CLASSES } from "@/lib/constants/home";
import type { ScanCalendarHeatmapProps } from "@/lib/interfaces/home";
import { cn } from "@/lib/utils";
import {
  buildScanCalendar,
  formatScanCalendarDate,
  moveScanCalendarSelection,
  SCAN_CALENDAR_DAYS_PER_WEEK,
  SCAN_CALENDAR_LABELED_WEEKDAYS,
  scanCalendarWeekdayLabel,
  type ScanCalendarPosition,
} from "@magic-vault/shared";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";

export function ScanCalendarHeatmap({ days }: ScanCalendarHeatmapProps) {
  const { t, i18n } = useTranslation("home");
  const locale = i18n.language;
  const calendar = useMemo(() => buildScanCalendar(days), [days]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const cellRefs = useRef(new Map<string, HTMLSpanElement>());
  const [selected, setSelected] = useState<ScanCalendarPosition | null>(null);
  const [hovered, setHovered] = useState<ScanCalendarPosition | null>(null);

  useEffect(() => {
    const scroller = scrollRef.current;
    if (scroller) scroller.scrollLeft = scroller.scrollWidth;
  }, [calendar]);

  const lastWeekIndex = calendar.weeks.length - 1;
  const lastWeek = calendar.weeks[lastWeekIndex];
  if (!lastWeek) return null;

  const today: ScanCalendarPosition = { weekIndex: lastWeekIndex, weekday: lastWeek.length - 1 };
  const active = hovered ?? selected ?? today;
  const focusable = selected ?? today;
  const activeCell = calendar.weeks[active.weekIndex]?.[active.weekday] ?? lastWeek[lastWeek.length - 1];
  const dayLabelOf = (date: string) =>
    formatScanCalendarDate(date, locale, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  const scansOf = (count: number) => t("activity.scans", { count });
  const summary = [
    t("activity.calendarLabel", { scans: t("activity.yearTotal", { count: calendar.totalScans }) }),
    calendar.busiestDay
      ? t("activity.calendarBusiestDay", {
          date: dayLabelOf(calendar.busiestDay.date),
          scans: scansOf(calendar.busiestDay.count),
        })
      : null,
  ]
    .filter(Boolean)
    .join(" ");

  const selectAndFocus = (position: ScanCalendarPosition) => {
    setSelected(position);
    const cell = calendar.weeks[position.weekIndex]?.[position.weekday];
    if (cell) cellRefs.current.get(cell.date)?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent, position: ScanCalendarPosition) => {
    const move = SCAN_CALENDAR_KEY_MOVES[event.key];
    if (move) {
      event.preventDefault();
      selectAndFocus(moveScanCalendarSelection(calendar, position, move));
    } else if (event.key === "Home") {
      event.preventDefault();
      selectAndFocus(moveScanCalendarSelection(calendar, { weekIndex: 0, weekday: 0 }, { weeks: 0, days: 0 }));
    } else if (event.key === "End") {
      event.preventDefault();
      selectAndFocus(today);
    }
  };

  return (
    <figure className="flex flex-col gap-2 px-1.5 md:px-2">
      <figcaption className="text-xs text-foreground tabular-nums">
        <span className="text-foreground/70">{dayLabelOf(activeCell?.date ?? "")}: </span>
        <span className="font-semibold">{scansOf(activeCell?.count ?? 0)}</span>
      </figcaption>
      <div ref={scrollRef} className="-mx-1 overflow-x-auto px-1 pt-0.5 pb-1">
        <div className="flex min-w-max flex-col gap-0.5 md:min-w-0 md:gap-1">
          <div aria-hidden className="flex gap-0.5 text-2xs text-foreground/70 md:gap-1">
            <span className="w-7 shrink-0" />
            {calendar.weeks.map((_, weekIndex) => {
              const label = calendar.monthLabels.find((month) => month.weekIndex === weekIndex);
              return (
                <span key={weekIndex} className="relative h-3.5 min-w-2.5 flex-1">
                  {label && (
                    <span className="absolute left-0 whitespace-nowrap">
                      {formatScanCalendarDate(label.date, locale, { month: "short" })}
                    </span>
                  )}
                </span>
              );
            })}
          </div>
          <div
            role="grid"
            aria-label={summary}
            className="flex flex-col gap-0.5 md:gap-1"
            onPointerLeave={() => setHovered(null)}
          >
            {Array.from({ length: SCAN_CALENDAR_DAYS_PER_WEEK }, (_, weekday) => (
              <div key={weekday} role="row" className="flex items-center gap-0.5 md:gap-1">
                <span aria-hidden className="w-7 shrink-0 truncate text-2xs leading-3 text-foreground/70">
                  {(SCAN_CALENDAR_LABELED_WEEKDAYS as readonly number[]).includes(weekday)
                    ? scanCalendarWeekdayLabel(weekday, locale)
                    : ""}
                </span>
                {calendar.weeks.map((week, weekIndex) => {
                  const cell = week[weekday];
                  if (!cell) return <span key={weekIndex} className="aspect-square min-w-2.5 flex-1" />;
                  const position = { weekIndex, weekday };
                  const isActive = active.weekIndex === weekIndex && active.weekday === weekday;
                  const isFocusable = focusable.weekIndex === weekIndex && focusable.weekday === weekday;
                  return (
                    <span
                      key={weekIndex}
                      ref={(element) => {
                        if (element) cellRefs.current.set(cell.date, element);
                        else cellRefs.current.delete(cell.date);
                      }}
                      role="gridcell"
                      tabIndex={isFocusable ? 0 : -1}
                      aria-selected={isActive}
                      aria-label={`${dayLabelOf(cell.date)}: ${scansOf(cell.count)}`}
                      onClick={() => setSelected(position)}
                      onKeyDown={(event) => handleKeyDown(event, position)}
                      onPointerEnter={(event) => {
                        if (event.pointerType === "mouse") setHovered(position);
                      }}
                      className={cn(
                        "aspect-square min-w-2.5 flex-1 cursor-pointer rounded-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-solid focus-visible:outline-ring",
                        SCAN_CALENDAR_LEVEL_CLASSES[cell.level],
                        isActive && "ring-2 ring-foreground",
                      )}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-2xs text-foreground/70">
        <span className="tabular-nums">{t("activity.yearTotal", { count: calendar.totalScans })}</span>
        <span aria-hidden className="flex items-center gap-1">
          {t("activity.less")}
          {SCAN_CALENDAR_LEVEL_CLASSES.map((levelClass) => (
            <span key={levelClass} className={cn("size-3 rounded-sm", levelClass)} />
          ))}
          {t("activity.more")}
        </span>
      </div>
    </figure>
  );
}
