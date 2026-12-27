import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, View } from "react-native";
import {
  buildScanCalendar,
  formatScanCalendarDate,
  SCAN_CALENDAR_DAYS_PER_WEEK,
  SCAN_CALENDAR_LABELED_WEEKDAYS,
  scanCalendarWeekdayLabel,
  type ScanCalendarPosition,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { useTheme } from "@/hooks/use-theme";
import {
  SCAN_CALENDAR_CELL_GAP,
  SCAN_CALENDAR_CELL_RADIUS,
  SCAN_CALENDAR_MIN_CELL_SIZE,
  SCAN_CALENDAR_LEVEL_OPACITIES,
  SCAN_CALENDAR_MONTH_LABEL_HEIGHT,
  SCAN_CALENDAR_WEEKDAY_LABEL_WIDTH,
} from "@/lib/constants/home";
import { SPACING } from "@/lib/constants/theme";
import type { ScanCalendarHeatmapProps } from "@/lib/interfaces/home";

export function ScanCalendarHeatmap({ days }: ScanCalendarHeatmapProps) {
  const { t, i18n } = useTranslation();
  const colors = useTheme();
  const locale = i18n.language;
  const calendar = useMemo(() => buildScanCalendar(days), [days]);
  const scrollRef = useRef<ScrollView>(null);
  const [selected, setSelected] = useState<ScanCalendarPosition | null>(null);
  const [rowWidth, setRowWidth] = useState(0);

  const lastWeekIndex = calendar.weeks.length - 1;
  const lastWeek = calendar.weeks[lastWeekIndex];
  if (!lastWeek) return null;

  const weekCount = calendar.weeks.length;
  const fittedCellSize =
    (rowWidth - SCAN_CALENDAR_WEEKDAY_LABEL_WIDTH - SPACING.xs - (weekCount - 1) * SCAN_CALENDAR_CELL_GAP) / weekCount;
  const cellSize = Math.max(SCAN_CALENDAR_MIN_CELL_SIZE, fittedCellSize);
  const active = selected ?? { weekIndex: lastWeekIndex, weekday: lastWeek.length - 1 };
  const activeCell = calendar.weeks[active.weekIndex]?.[active.weekday] ?? lastWeek[lastWeek.length - 1];
  const dayLabelOf = (date: string) =>
    formatScanCalendarDate(date, locale, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  const scansOf = (count: number) => t("home.activity.scans", { count });
  const yearTotal = t("home.activity.yearTotal", { count: calendar.totalScans });
  const summary = [
    t("home.activity.calendarLabel", { scans: yearTotal }),
    calendar.busiestDay
      ? t("home.activity.calendarBusiestDay", {
          date: dayLabelOf(calendar.busiestDay.date),
          scans: scansOf(calendar.busiestDay.count),
        })
      : null,
  ]
    .filter(Boolean)
    .join(" ");
  const cellColorOf = (level: number) => (level === 0 ? colors.tonal : colors.measures.activity.fill);
  const cellStyle = (level: number, size = cellSize) => ({
    width: size,
    height: size,
    borderRadius: SCAN_CALENDAR_CELL_RADIUS,
    backgroundColor: cellColorOf(level),
    opacity: SCAN_CALENDAR_LEVEL_OPACITIES[level],
  });

  return (
    <View style={{ gap: SPACING.sm, paddingHorizontal: SPACING.xs }}>
      <AppText size="sm">
        <AppText size="sm" tone="secondary">
          {`${dayLabelOf(activeCell?.date ?? "")}: `}
        </AppText>
        <AppText size="sm" weight="semibold">
          {scansOf(activeCell?.count ?? 0)}
        </AppText>
      </AppText>
      <View
        style={{ flexDirection: "row", gap: SPACING.xs }}
        onLayout={(event) => setRowWidth(event.nativeEvent.layout.width)}
      >
        <View
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          style={{ width: SCAN_CALENDAR_WEEKDAY_LABEL_WIDTH, paddingTop: SCAN_CALENDAR_MONTH_LABEL_HEIGHT, gap: SCAN_CALENDAR_CELL_GAP }}
        >
          {Array.from({ length: SCAN_CALENDAR_DAYS_PER_WEEK }, (_, weekday) => (
            <View key={weekday} style={{ height: cellSize, justifyContent: "center" }}>
              {(SCAN_CALENDAR_LABELED_WEEKDAYS as readonly number[]).includes(weekday) ? (
                <AppText size="2xs" tone="secondary" numberOfLines={1}>
                  {scanCalendarWeekdayLabel(weekday, locale)}
                </AppText>
              ) : null}
            </View>
          ))}
        </View>
        <ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
        >
          <View accessible accessibilityRole="image" accessibilityLabel={summary}>
            <View style={{ flexDirection: "row", gap: SCAN_CALENDAR_CELL_GAP, height: SCAN_CALENDAR_MONTH_LABEL_HEIGHT }}>
              {calendar.weeks.map((_, weekIndex) => {
                const label = calendar.monthLabels.find((month) => month.weekIndex === weekIndex);
                return (
                  <View key={weekIndex} style={{ width: cellSize, overflow: "visible" }}>
                    {label ? (
                      <AppText size="2xs" tone="secondary" numberOfLines={1} style={{ position: "absolute", left: 0, width: SCAN_CALENDAR_MIN_CELL_SIZE * 4 }}>
                        {formatScanCalendarDate(label.date, locale, { month: "short" })}
                      </AppText>
                    ) : null}
                  </View>
                );
              })}
            </View>
            <View style={{ flexDirection: "row", gap: SCAN_CALENDAR_CELL_GAP }}>
              {calendar.weeks.map((week, weekIndex) => (
                <View key={weekIndex} style={{ gap: SCAN_CALENDAR_CELL_GAP }}>
                  {Array.from({ length: SCAN_CALENDAR_DAYS_PER_WEEK }, (_, weekday) => {
                    const cell = week[weekday];
                    if (!cell) return <View key={weekday} style={{ width: cellSize, height: cellSize }} />;
                    const isActive = active.weekIndex === weekIndex && active.weekday === weekday;
                    return (
                      <Pressable
                        key={weekday}
                        accessibilityRole="button"
                        accessibilityLabel={`${dayLabelOf(cell.date)}: ${scansOf(cell.count)}`}
                        accessibilityState={{ selected: isActive }}
                        onPress={() => setSelected({ weekIndex, weekday })}
                        hitSlop={SCAN_CALENDAR_CELL_GAP}
                        style={{ width: cellSize, height: cellSize }}
                      >
                        <View style={cellStyle(cell.level)} />
                        {isActive ? (
                          <View
                            style={{
                              position: "absolute",
                              top: 0,
                              left: 0,
                              right: 0,
                              bottom: 0,
                              borderRadius: SCAN_CALENDAR_CELL_RADIUS,
                              borderWidth: 2,
                              borderColor: colors.foreground,
                            }}
                          />
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>
          </View>
        </ScrollView>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: SPACING.sm }}>
        <AppText size="2xs" tone="secondary">
          {yearTotal}
        </AppText>
        <View
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}
        >
          <AppText size="2xs" tone="secondary">
            {t("home.activity.less")}
          </AppText>
          {SCAN_CALENDAR_LEVEL_OPACITIES.map((_, level) => (
            <View key={level} style={cellStyle(level, SCAN_CALENDAR_MIN_CELL_SIZE)} />
          ))}
          <AppText size="2xs" tone="secondary">
            {t("home.activity.more")}
          </AppText>
        </View>
      </View>
    </View>
  );
}
