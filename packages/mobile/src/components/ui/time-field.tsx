import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SelectField } from "@/components/ui/select-field";
import { useNativeColorScheme } from "@/hooks/use-native-color-scheme";
import { useTheme } from "@/hooks/use-theme";
import { clockTimeFromDate, localDateFromClockTime } from "@/lib/dates";
import type { TimeFieldProps } from "@/lib/interfaces/ui";

export function TimeField({ label, time, onChange }: TimeFieldProps) {
  const { t, i18n } = useTranslation();
  const colors = useTheme();
  const colorScheme = useNativeColorScheme();
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const date = localDateFromClockTime(time);
  return (
    <>
      <SelectField
        label={label}
        value={date.toLocaleTimeString(i18n.language, { timeStyle: "short" })}
        placeholder={label}
        onPress={() => setIsPickerOpen(true)}
      />
      {isPickerOpen ? (
        <DateTimePicker
          value={date}
          mode="time"
          presentation="dialog"
          accentColor={colors.primary}
          themeVariant={colorScheme}
          positiveButton={{ label: t("dayPicker.choose") }}
          negativeButton={{ label: t("dayPicker.cancel") }}
          onValueChange={(_event, next) => {
            setIsPickerOpen(false);
            onChange(clockTimeFromDate(next));
          }}
          onDismiss={() => setIsPickerOpen(false)}
        />
      ) : null}
    </>
  );
}
