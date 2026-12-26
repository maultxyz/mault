import { activeScanSessionsByOrg, type ActiveScanSession } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { SectionHeader } from "@/components/ui/section-header";
import { activeScanSessionsQueryOptions } from "@/features/admin/api/staff";
import { StaffToolsGate } from "@/features/admin/components/staff-tools-gate";
import { SPACING } from "@/lib/constants/theme";
import { formatDateTime } from "@/lib/dates";

function ScanSessionsScreen() {
  const { t, i18n } = useTranslation();
  const sessions = useQuery(activeScanSessionsQueryOptions);
  const groups = activeScanSessionsByOrg(sessions.data ?? []);
  const collectionLabel = (session: ActiveScanSession) => {
    const collection = session.collectionName ?? t("admin.scanSessions.unknownCollection");
    return session.gameName ? t("admin.scanSessions.collectionWithGame", { collection, game: session.gameName }) : collection;
  };
  return (
    <Screen
      onRefresh={() => sessions.refetch()}
      header={<PageHeader title={t("admin.scanSessions.title")} onBack={() => router.back()} />}
    >
      {sessions.isPending ? (
        <ListSkeleton rows={4} leading="none" hasSubtitle subtitleLines={2} />
      ) : sessions.isError && !sessions.data ? (
        <QueryErrorState
          title={t("admin.scanSessions.loadFailed")}
          error={sessions.error}
          onRetry={() => void sessions.refetch()}
          isRetrying={sessions.isFetching}
        />
      ) : groups.length === 0 ? (
        <EmptyState icon="scan" title={t("admin.scanSessions.empty")} description={t("admin.scanSessions.emptyDescription")} />
      ) : (
        groups.map((group) => (
          <View key={group[0].orgId} style={{ gap: SPACING.sm }}>
            <SectionHeader title={group[0].orgName ?? group[0].orgId} />
            <ListGroup>
              {group.map((session) => (
                <ListRow
                  key={session.collectionGuid}
                  title={session.displayName}
                  value={t("admin.scanSessions.scans", { count: session.scansThisSession })}
                  subtitle={[
                    collectionLabel(session),
                    t("admin.scanSessions.timing", {
                      started: formatDateTime(session.startedAt, i18n.language),
                      lastActivity: formatDateTime(session.lastActivityAt, i18n.language),
                    }),
                  ].join("\n")}
                  subtitleNumberOfLines={4}
                />
              ))}
            </ListGroup>
          </View>
        ))
      )}
    </Screen>
  );
}

export default function AdminScanSessionsRoute() {
  return (
    <StaffToolsGate>
      <ScanSessionsScreen />
    </StaffToolsGate>
  );
}
