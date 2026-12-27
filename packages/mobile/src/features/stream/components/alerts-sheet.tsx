import { useTranslation } from "react-i18next";
import { AccessibilityInfo, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { PullToRefreshControl } from "@/components/ui/pull-to-refresh-control";
import { Sheet } from "@/components/ui/sheet";
import { BulkJobAlert } from "@/features/bulk-jobs/components/background-tasks-alerts";
import { useAlertsRefresh } from "@/features/stream/api/use-alerts-refresh";
import { TrayNotificationList } from "@/features/stream/components/tray-notification-list";
import { SPACING } from "@/lib/constants/theme";
import type { AlertsSheetProps } from "@/lib/interfaces/stream";

export function AlertsSheet({ visible, notifications, onOpenBackgroundTasks, onClose }: AlertsSheetProps) {
  const { t } = useTranslation();
  const { needsAction, updates, runningJobs, count } = notifications;
  const clearableUpdates = updates.filter(({ onDismiss }) => onDismiss);
  const { refresh, isRefreshing } = useAlertsRefresh();
  const refreshAlerts = async () => {
    const succeeded = await refresh();
    AccessibilityInfo.announceForAccessibility(succeeded ? t("alerts.refreshed") : t("alerts.refreshFailed"));
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t("alerts.title")}
      contentContainerStyle={{ gap: SPACING.lg }}
      headerAction={
        <IconButton
          icon="refresh"
          variant="plain"
          accessibilityLabel={t("alerts.refresh")}
          disabled={isRefreshing}
          onPress={() => void refreshAlerts()}
        />
      }
      refreshControl={<PullToRefreshControl onRefresh={() => refreshAlerts()} />}
    >
      {count + runningJobs.length === 0 ? <EmptyState icon="bell" title={t("alerts.empty")} /> : null}
      <TrayNotificationList title={t("alerts.needsAction")} notifications={needsAction} />
      {runningJobs.length > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <AppText size="sm" weight="semibold" accessibilityRole="header">
            {t("alerts.inProgress")}
          </AppText>
          {runningJobs.map((job) => (
            <BulkJobAlert key={job.guid} job={job} />
          ))}
        </View>
      ) : null}
      <TrayNotificationList
        title={t("alerts.updates")}
        notifications={updates}
        action={
          clearableUpdates.length > 1 ? (
            <Button
              variant="ghost"
              label={t("alerts.clearAll")}
              onPress={() => {
                clearableUpdates.forEach(({ onDismiss }) => onDismiss?.());
                AccessibilityInfo.announceForAccessibility(t("alerts.dismissed"));
              }}
            />
          ) : undefined
        }
      />
      {onOpenBackgroundTasks ? (
        <Button variant="ghost" label={t("bulkJobs.page.seeAll")} onPress={onOpenBackgroundTasks} />
      ) : null}
    </Sheet>
  );
}
