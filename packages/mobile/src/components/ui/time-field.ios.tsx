import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { useNativeColorScheme } from "@/hooks/use-native-color-scheme";
import { useTheme } from "@/hooks/use-theme";
import { SPACING } from "@/lib/constants/theme";
import { MIN_TOUCH_TARGET } from "@/lib/constants/ui";
import { clockTimeFromDate, localDateFromClockTime } from "@/lib/dates";
import type { TimeFieldProps } from "@/lib/interfaces/ui";

export function TimeField({ label, time, onChange }: TimeFieldProps) {
  const { i18n } = useTranslation();
  const colors = useTheme();
  const colorScheme = useNativeColorScheme();
  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: SPACING.sm,
        minHeight: MIN_TOUCH_TARGET,
      }}
    >
      <AppText weight="medium">{label}</AppText>
      <DateTimePicker
        value={localDateFromClockTime(time)}
        mode="time"
        display="compact"
        accentColor={colors.primary}
        themeVariant={colorScheme}
        locale={i18n.language}
        onValueChange={(_event, next) => onChange(clockTimeFromDate(next))}
      />
    </View>
  );
}
