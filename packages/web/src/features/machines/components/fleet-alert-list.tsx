import { EmptyState } from "@/components/empty-state";
import { ListPagination } from "@/components/list-pagination";
import { formatDateTime } from "@/features/business/lib/format";
import { useClientPagination } from "@/hooks/use-client-pagination";
import { FLEET_ALERTS_PAGE_SIZE } from "@/lib/constants/pagination";
import type { FleetAlertListProps } from "@/lib/interfaces/machines";
import { IconBellRinging } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function FleetAlertList({ alerts }: FleetAlertListProps) {
  const { t } = useTranslation("machines");
  const pagination = useClientPagination(alerts, FLEET_ALERTS_PAGE_SIZE);
  return (
    <section aria-labelledby="fleet-alerts-heading" className="flex flex-col gap-2">
      <h2 id="fleet-alerts-heading" className="font-heading text-base font-semibold">
        {t("overview.alerts")}
      </h2>
      {alerts.length === 0 ? (
        <EmptyState
          size="compact"
          icon={IconBellRinging}
          title={t("overview.noAlerts")}
          description={t("overview.noAlertsDescription")}
        />
      ) : (
        <>
          <ul className="divide-y divide-border rounded-card border bg-card">
            {pagination.pageItems.map((alert) => (
              <li key={alert.guid} className="flex flex-col gap-0.5 px-4 py-3">
                <p className="text-sm font-medium">{alert.title}</p>
                <p className="text-xs text-foreground/70">
                  {[
                    t(`overview.alertTypes.${alert.type}`),
                    alert.deviceName,
                    formatDateTime(alert.createdAt),
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </p>
                {alert.description && (
                  <p className="whitespace-pre-wrap text-xs text-foreground/70">
                    {alert.description.replace(/\*\*/g, "")}
                  </p>
                )}
              </li>
            ))}
          </ul>
          <ListPagination pagination={pagination} />
        </>
      )}
    </section>
  );
}
