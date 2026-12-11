import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { Skeleton } from "@/components/ui/skeleton";
import { useRaspberryPiHub } from "@/features/raspberry-pis/api/use-raspberry-pi-hub";
import { RaspberryPiHubCard } from "@/features/raspberry-pis/components/raspberry-pi-hub-card";
import { RASPBERRY_PI_SETUP_ROUTE } from "@/lib/constants/raspberry-pis";
import { SPACING, SURFACE_RADIUS } from "@/lib/constants/theme";

export default function RaspberryPisScreen() {
  const { t } = useTranslation();
  const hub = useRaspberryPiHub();

  return (
    <Screen
      onRefresh={() => hub.refetch()}
      header={<PageHeader title={t("machines.hub.title")} subtitle={t("machines.hub.description")} onBack={() => router.back()} />}
    >
      {hub.isFlagLoading || hub.isLoading ? (
        <View style={{ gap: SPACING.lg }}>
          <Skeleton height={180} radius={SURFACE_RADIUS} />
          <Skeleton height={180} radius={SURFACE_RADIUS} />
        </View>
      ) : hub.isError && hub.entries.length === 0 ? (
        <QueryErrorState title={t("machines.hub.loadFailed")} onRetry={() => void hub.refetch()} />
      ) : !hub.isEnabled || hub.entries.length === 0 ? (
        <EmptyState
          icon="sorter"
          title={t("machines.hub.empty.title")}
          description={t("machines.hub.empty.description")}
          action={
            hub.isEnabled ? (
              <Button
                icon="plus"
                label={t("machines.hub.empty.action")}
                onPress={() => router.push(RASPBERRY_PI_SETUP_ROUTE)}
              />
            ) : undefined
          }
        />
      ) : (
        <View style={{ gap: SPACING.lg }}>
          {hub.entries.map((entry) => (
            <RaspberryPiHubCard key={entry.host.guid} entry={entry} />
          ))}
        </View>
      )}
    </Screen>
  );
}
