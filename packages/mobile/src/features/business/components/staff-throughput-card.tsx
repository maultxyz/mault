import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Surface } from "@/components/ui/surface";
import { SPACING } from "@/lib/constants/theme";
import { formatDateTime } from "@/lib/dates";
import type { StaffThroughputCardProps } from "@/lib/interfaces/business";

export function StaffThroughputCard({ row }: StaffThroughputCardProps) {
  const { t, i18n } = useTranslation();
  const count = new Intl.NumberFormat(i18n.language);
  const percent = new Intl.NumberFormat(i18n.language, { style: "percent", maximumFractionDigits: 1 });
  const figures = [
    { label: t("business.staff.scans"), value: count.format(row.scans) },
    { label: t("business.staff.matched"), value: row.scans > 0 ? percent.format(row.matched / row.scans) : "-" },
    { label: t("business.staff.corrected"), value: count.format(row.corrected) },
    { label: t("business.staff.actions"), value: count.format(row.actions) },
  ];
  return (
    <Surface style={{ gap: SPACING.sm }}>
      <AppText weight="medium">{row.userName}</AppText>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.md }}>
        {figures.map(({ label, value }) => (
          <View key={label} accessible accessibilityLabel={`${label}: ${value}`} style={{ flexGrow: 1 }}>
            <AppText weight="semibold">{value}</AppText>
            <AppText size="xs" tone="secondary">
              {label}
            </AppText>
          </View>
        ))}
      </View>
      {row.lastScanAt ? (
        <AppText size="xs" tone="secondary">
          {t("business.staff.lastScan", { date: formatDateTime(row.lastScanAt, i18n.language) })}
        </AppText>
      ) : null}
    </Surface>
  );
}
