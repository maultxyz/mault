import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/ui/section-header";
import { Surface } from "@/components/ui/surface";
import { FLEET_ALERTS_PAGE_SIZE } from "@/lib/constants/machines";
import { SPACING } from "@/lib/constants/theme";
import { formatDateTime } from "@/lib/dates";
import type { FleetAlertListProps } from "@/lib/interfaces/machines";

export function FleetAlertList({ alerts }: FleetAlertListProps) {
  const { t, i18n } = useTranslation();
  const [visibleCount, setVisibleCount] = useState(FLEET_ALERTS_PAGE_SIZE);
  return (
    <View style={{ gap: SPACING.sm }}>
      <SectionHeader title={t("machines.overview.alerts")} />
      {alerts.length === 0 ? (
        <EmptyState icon="bell" title={t("machines.overview.noAlerts")} description={t("machines.overview.noAlertsDescription")} />
      ) : (
        alerts.slice(0, visibleCount).map((alert) => (
          <Surface key={alert.guid} style={{ gap: SPACING.xs }}>
            <AppText weight="medium">{alert.title}</AppText>
            <AppText size="xs" tone="secondary">
              {[t(`machines.overview.alertTypes.${alert.type}`), alert.deviceName, formatDateTime(alert.createdAt, i18n.language)]
                .filter(Boolean)
                .join(", ")}
            </AppText>
            {alert.description ? (
              <AppText size="sm" tone="secondary">
                {alert.description.replace(/\*\*/g, "")}
              </AppText>
            ) : null}
          </Surface>
        ))
      )}
      {alerts.length > visibleCount ? (
        <Button
          variant="secondary"
          label={t("machines.overview.showMoreAlerts")}
          onPress={() => setVisibleCount((count) => count + FLEET_ALERTS_PAGE_SIZE)}
        />
      ) : null}
    </View>
  );
}
