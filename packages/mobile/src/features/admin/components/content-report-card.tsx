import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Pill } from "@/components/ui/pill";
import { Surface } from "@/components/ui/surface";
import { SPACING } from "@/lib/constants/theme";
import { formatDateTime } from "@/lib/dates";
import type { ContentReportCardProps } from "@/lib/interfaces/admin-staff";

export function ContentReportCard({ report, isResolving, onResolve }: ContentReportCardProps) {
  const { t, i18n } = useTranslation();
  const facts = [
    { label: t("admin.reports.organization"), value: report.orgName ?? report.orgId },
    { label: t("admin.reports.contact"), value: report.guestContact },
    { label: t("admin.reports.note"), value: report.guestNote },
    { label: t("admin.reports.details"), value: report.details },
    { label: t("admin.reports.reportedOn"), value: formatDateTime(report.createdAt, i18n.language) },
    {
      label: t("admin.reports.resolvedOn"),
      value: report.resolvedAt ? formatDateTime(report.resolvedAt, i18n.language) : null,
    },
  ];
  return (
    <Surface style={{ gap: SPACING.md }}>
      <View style={{ gap: SPACING.xs }}>
        <AppText weight="semibold" accessibilityRole="header">
          {report.guestName}
        </AppText>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.xs }}>
          <Pill tone="warning" label={t(`admin.reports.reasons.${report.reason}`)} />
          <Pill label={t(`admin.reports.sources.${report.source}`)} />
        </View>
      </View>
      {facts.map(({ label, value }) =>
        value ? (
          <View key={label}>
            <AppText size="xs" tone="secondary">
              {label}
            </AppText>
            <AppText size="sm" selectable>
              {value}
            </AppText>
          </View>
        ) : null,
      )}
      {report.status === "open" ? (
        <Button
          variant="secondary"
          icon="check"
          label={t("admin.reports.resolve")}
          accessibilityLabel={t("admin.reports.resolveFor", { name: report.guestName })}
          loading={isResolving}
          onPress={() => onResolve(report)}
        />
      ) : null}
    </Surface>
  );
}
