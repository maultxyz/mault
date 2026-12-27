import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { DAYS_PER_WEEK, addCalendarDays, addCalendarMonths, calendarMonthWeeks, orgEventOccurrences } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { useTheme } from "@/hooks/use-theme";
import { ORG_EVENTS_ANY_SUNDAY, ORG_EVENTS_DAY_SIZE, ORG_EVENTS_DOT_SIZE } from "@/lib/constants/org-events";
import { SPACING } from "@/lib/constants/theme";
import { localDateFromIsoDay } from "@/lib/dates";
import type { OrgEventsCalendarProps } from "@/lib/interfaces/org-events";

export function OrgEventsCalendar({ events, today, selectedDay, onSelectDay }: OrgEventsCalendarProps) {
  const { t, i18n } = useTranslation();
  const colors = useTheme();
  const month = selectedDay.slice(0, 7);
  const weekStart = i18n.language.startsWith("en") ? 0 : 1;
  const formatDay = (day: string, options: Intl.DateTimeFormatOptions) =>
    localDateFromIsoDay(day).toLocaleDateString(i18n.language, options);
  const changeMonth = (monthsToAdd: number) => {
    const nextMonth = addCalendarMonths(month, monthsToAdd);
    onSelectDay(today.startsWith(nextMonth) ? today : `${nextMonth}-01`);
  };

  return (
    <View style={{ gap: SPACING.sm }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: SPACING.sm }}>
        <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
          <AppText weight="semibold">{formatDay(`${month}-01`, { month: "long", year: "numeric" })}</AppText>
        </View>
        <Button label={t("settings.orgEvents.today")} variant="secondary" size="sm" onPress={() => onSelectDay(today)} />
        <IconButton icon="back" variant="plain" accessibilityLabel={t("settings.orgEvents.previousMonth")} onPress={() => changeMonth(-1)} />
        <IconButton icon="chevron" variant="plain" accessibilityLabel={t("settings.orgEvents.nextMonth")} onPress={() => changeMonth(1)} />
      </View>
      <View style={{ flexDirection: "row" }} accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {Array.from({ length: DAYS_PER_WEEK }, (_, index) => (
          <AppText key={index} size="xs" tone="secondary" style={{ flex: 1, textAlign: "center" }}>
            {formatDay(addCalendarDays(ORG_EVENTS_ANY_SUNDAY, weekStart + index), { weekday: "short" })}
          </AppText>
        ))}
      </View>
      {calendarMonthWeeks(month, weekStart).map((week, weekIndex) => (
        <View key={weekIndex} style={{ flexDirection: "row" }}>
          {week.map((day, dayIndex) => {
            if (!day) return <View key={dayIndex} style={{ flex: 1 }} />;
            const count = orgEventOccurrences(events, day, day).length;
            const isSelected = day === selectedDay;
            return (
              <Pressable
                key={day}
                accessibilityRole="button"
                accessibilityLabel={t("settings.orgEvents.eventsOnDay", { count, day: formatDay(day, { dateStyle: "full" }) })}
                accessibilityState={{ selected: isSelected }}
                onPress={() => onSelectDay(day)}
                style={{ flex: 1, alignItems: "center" }}
              >
                <View
                  style={{
                    minWidth: ORG_EVENTS_DAY_SIZE,
                    minHeight: ORG_EVENTS_DAY_SIZE,
                    borderRadius: ORG_EVENTS_DAY_SIZE / 2,
                    borderWidth: day === today ? 1 : 0,
                    borderColor: colors.foreground,
                    backgroundColor: isSelected ? colors.primary : count > 0 ? colors.tonal : undefined,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <AppText
                    size="sm"
                    weight={count > 0 ? "semibold" : "regular"}
                    style={{ color: isSelected ? colors.primaryForeground : colors.foreground, fontVariant: ["tabular-nums"] }}
                  >
                    {String(Number(day.slice(8)))}
                  </AppText>
                  <View
                    style={{
                      width: ORG_EVENTS_DOT_SIZE,
                      height: ORG_EVENTS_DOT_SIZE,
                      borderRadius: ORG_EVENTS_DOT_SIZE / 2,
                      backgroundColor: count === 0 ? "transparent" : isSelected ? colors.primaryForeground : colors.primary,
                    }}
                  />
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
