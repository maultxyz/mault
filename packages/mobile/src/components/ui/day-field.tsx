import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SelectField } from "@/components/ui/select-field";
import { useNativeColorScheme } from "@/hooks/use-native-color-scheme";
import { useTheme } from "@/hooks/use-theme";
import { isoDayFromDate, localDateFromIsoDay } from "@/lib/dates";
import type { DayFieldProps } from "@/lib/interfaces/ui";

export function DayField({ label, day, onChange, minimumDay, maximumDay }: DayFieldProps) {
  const { t, i18n } = useTranslation();
  const colors = useTheme();
  const colorScheme = useNativeColorScheme();
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const date = localDateFromIsoDay(day);
  return (
    <>
      <SelectField
        label={label}
        value={date.toLocaleDateString(i18n.language, { dateStyle: "medium" })}
        placeholder={label}
        onPress={() => setIsPickerOpen(true)}
      />
      {isPickerOpen ? (
        <DateTimePicker
          value={date}
          mode="date"
          presentation="dialog"
          minimumDate={minimumDay ? localDateFromIsoDay(minimumDay) : undefined}
          maximumDate={maximumDay ? localDateFromIsoDay(maximumDay) : undefined}
          accentColor={colors.primary}
          themeVariant={colorScheme}
          positiveButton={{ label: t("dayPicker.choose") }}
          negativeButton={{ label: t("dayPicker.cancel") }}
          onValueChange={(_event, next) => {
            setIsPickerOpen(false);
            onChange(isoDayFromDate(next));
          }}
          onDismiss={() => setIsPickerOpen(false)}
        />
      ) : null}
    </>
  );
}
