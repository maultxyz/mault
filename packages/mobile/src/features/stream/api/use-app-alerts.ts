import { useQuery } from "@tanstack/react-query";
import { useMemo, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { useMobileAccountToolsEnabled } from "@/features/org/api/use-mobile-account-tools-enabled";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { activeAnnouncementsQueryOptions } from "@/features/stream/api/announcements";
import { useDeployNotice } from "@/features/stream/api/use-app-stream";
import { readDismissedAlertIds, subscribeToDismissedAlerts } from "@/features/stream/lib/dismissed-alerts-store";
import { useActiveOrgId } from "@/hooks/use-org";
import type { AppAlert } from "@/lib/interfaces/stream";

export function useAppAlerts(): AppAlert[] {
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const sorter = useSorter();
  const deployNotice = useDeployNotice();
  const { data: announcements } = useQuery(activeAnnouncementsQueryOptions(orgId));
  const canDismiss = useMobileAccountToolsEnabled();
  const dismissedAlertIds = useSyncExternalStore(subscribeToDismissedAlerts, readDismissedAlertIds);
  const firmwareMissing = sorter.isConnected && sorter.isReady && !sorter.firmwareVersion;

  return useMemo(() => {
    const alerts: (AppAlert | null)[] = [
        deployNotice ? { id: `deploy-${deployNotice.guid}`, severity: "info" as const, message: deployNotice.message, isDismissible: canDismiss } : null,
        firmwareMissing ? { id: "firmware-version-missing", severity: "danger" as const, message: t("alerts.firmwareMissing") } : null,
        ...(announcements ?? []).map((announcement) => ({
          id: `announcement-${announcement.guid}`,
          severity: announcement.severity,
          message: announcement.message,
          link: announcement.link,
          isDismissible: canDismiss,
        })),
    ];
    return alerts.filter(
      (alert): alert is AppAlert => alert !== null && !(alert.isDismissible && dismissedAlertIds.includes(alert.id)),
    );
  }, [announcements, canDismiss, deployNotice, dismissedAlertIds, firmwareMissing, t]);
}
