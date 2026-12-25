import { useQuery } from "@tanstack/react-query";
import { Redirect } from "expo-router";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { localAuditEventsQueryOptions } from "@/features/account/api/local-account";
import { SettingsPage } from "@/features/settings/components/settings-page";
import { useActiveOrg } from "@/hooks/use-org";
import { AUTH_PROVIDER } from "@/lib/constants/config";
import { ACTIVITY_LOG_MAX_EVENTS, ORG_MANAGER_ROLES } from "@/lib/constants/settings";
import { formatDateTime } from "@/lib/dates";

export default function ActivityLogScreen() {
  const { t, i18n } = useTranslation();
  const org = useActiveOrg();
  const isAvailable = AUTH_PROVIDER === "local" && ORG_MANAGER_ROLES.includes(org?.role ?? "");
  const events = useQuery({ ...localAuditEventsQueryOptions(org?.id ?? null), enabled: isAvailable });
  if (!isAvailable) return <Redirect href="/settings" />;
  return (
    <SettingsPage
      title={t("settings.org.activityLog.title")}
      isLoading={events.isPending}
      isLoadError={events.isError && !events.data}
      isRetryingLoad={events.isFetching}
      onRetryLoad={() => void events.refetch()}
      onRefresh={() => events.refetch()}
    >
      {events.data?.length === 0 ? (
        <EmptyState icon="clock" title={t("settings.org.activityLog.empty")} />
      ) : (
        <ListGroup>
          {(events.data ?? []).slice(0, ACTIVITY_LOG_MAX_EVENTS).map((event) => (
            <ListRow
              key={event.id}
              title={event.eventType}
              subtitle={[
                [event.actor, event.target].filter(Boolean).join(" → "),
                formatDateTime(event.createdAt, i18n.language),
              ]
                .filter(Boolean)
                .join("\n")}
              subtitleNumberOfLines={3}
            />
          ))}
        </ListGroup>
      )}
    </SettingsPage>
  );
}
