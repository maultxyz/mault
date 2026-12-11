import { EmptyState } from "@/components/empty-state";
import { ListPagination } from "@/components/list-pagination";
import { FleetHealthSkeleton } from "@/features/business/components/fleet-health-skeleton";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { PlanNotice } from "@/components/plan-notice";
import { Badge } from "@/components/ui/badge";
import { useBilling } from "@/features/billing/api/use-billing";
import { fleetQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { formatDateTime } from "@/features/business/lib/format";
import { useClientPagination } from "@/hooks/use-client-pagination";
import { FLEET_ALERTS_PAGE_SIZE } from "@/lib/constants/pagination";
import type { FleetHealthPanelProps } from "@/lib/interfaces/business";
import { IconBellRinging } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { appLocale } from "@/lib/format";

export function FleetHealthPanel({ showsDevices }: FleetHealthPanelProps) {
  const { t } = useTranslation("business");
  const { orgId } = useBusinessAccess();
  const { billing } = useBilling();
  const isFleetHealthLocked = billing?.fleetHealth === false;
  const fleetOptions = fleetQueryOptions(orgId);
  const { data: fleet, isLoading, isError, refetch } = useQuery({
    ...fleetOptions,
    enabled: fleetOptions.enabled && !isFleetHealthLocked,
  });
  const alerts = (fleet?.alerts ?? []).filter((alert) => alert.type !== "maintenance");
  const alertsPagination = useClientPagination(
    alerts,
    FLEET_ALERTS_PAGE_SIZE,
  );

  if (isFleetHealthLocked) {
    return (
      <div className="flex flex-col gap-2">
        <div>
          <h2 className="font-heading text-sm font-semibold">{t("fleet.title")}</h2>
          <p className="text-xs text-foreground/70">{t("fleet.description")}</p>
        </div>
        <PlanNotice message={t("fleet.notInPlan")} />
      </div>
    );
  }

  if (isLoading || !fleet) {
    return isError ? (
      <LoadErrorCallout
        message={t("errors.loadFailed")}
        onRetry={() => void refetch()}
      />
    ) : (
      <FleetHealthSkeleton />
    );
  }

  return (
    <div className="flex flex-col gap-4 md:gap-2">
      <div>
        <h2 className="font-heading text-sm font-semibold">{t("fleet.title")}</h2>
        <p className="text-xs text-foreground/70">{t("fleet.description")}</p>
      </div>
      {showsDevices && (
        <div className="grid gap-3 md:gap-2 md:grid-cols-2 xl:grid-cols-3">
          {fleet.devices.map((device) => {
            const recentAlerts = device.recentAlerts.filter((alert) => alert.type !== "maintenance");
            return (
              <div key={device.guid} className="flex flex-col gap-3 md:gap-2 rounded-card bg-card p-4 md:p-2.5">
                <div className="flex items-center gap-2">
                  <p className="min-w-0 flex-1 truncate text-sm font-medium">
                    {device.name}
                  </p>
                  {device.isConnected ? (
                    <Badge variant="success">{t("fleet.connected")}</Badge>
                  ) : (
                    <Badge variant="outline">{t("fleet.offline")}</Badge>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <p className="text-foreground/70">{t("fleet.cardsSorted")}</p>
                    <p className="font-semibold tabular-nums">
                      {device.cardsSorted.toLocaleString(appLocale())}
                    </p>
                  </div>
                  <div>
                    <p className="text-foreground/70">{t("fleet.lastSeen")}</p>
                    <p className="font-semibold">{formatDateTime(device.lastSeenAt)}</p>
                  </div>
                </div>
                {recentAlerts.length > 0 && (
                  <ul className="flex flex-col gap-1 text-xs">
                    {recentAlerts.slice(0, 3).map((alert) => (
                      <li key={alert.guid} className="flex items-center gap-1.5">
                        <IconBellRinging className="size-3 shrink-0 text-foreground/70" />
                        <span className="min-w-0 flex-1 truncate">{alert.title}</span>
                        <span className="shrink-0 text-foreground/70">
                          {formatDateTime(alert.createdAt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="font-heading text-sm font-semibold">{t("fleet.alerts")}</h2>
        {alerts.length === 0 ? (
          <EmptyState
            size="compact"
            icon={IconBellRinging}
            title={t("fleet.noAlerts")}
            description={t("fleet.noAlertsDescription")}
          />
        ) : (
          <>
            <div className="flex flex-col divide-y divide-border overflow-hidden rounded-card bg-card">
              {alertsPagination.pageItems.map((alert) => (
                <div key={alert.guid} className="flex flex-col gap-0.5 px-3 py-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="destructive">
                      {t(`fleet.types.${alert.type}`)}
                    </Badge>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">
                      {alert.title}
                    </span>
                    <span className="shrink-0 text-xs text-foreground/70">
                      {formatDateTime(alert.createdAt)}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap text-xs text-foreground/70">
                    {alert.deviceName ? `${alert.deviceName}: ` : ""}
                    {alert.description.replace(/\*\*/g, "")}
                  </p>
                </div>
              ))}
            </div>
            <ListPagination pagination={alertsPagination} />
          </>
        )}
      </section>

    </div>
  );
}
