import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Surface } from "@/components/ui/surface";
import { useCalibrationHistory } from "@/features/calibration/api/use-calibration-history";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { CALIBRATION_HISTORY_KINDS } from "@/lib/constants/calibration";
import { BUSY_PHASES } from "@/lib/constants/sorter";
import { SPACING } from "@/lib/constants/theme";
import { formatDateTime } from "@/lib/dates";
import type { CalibrationHistoryCard, CalibrationHistoryKind } from "@/lib/interfaces/calibration";

export default function CalibrationHistoryScreen() {
  const { t, i18n } = useTranslation();
  const [kind, setKind] = useState<CalibrationHistoryKind>("modules");
  const { device, query, cards, revert, isReverting } = useCalibrationHistory(kind);
  const isSorterBusy = (BUSY_PHASES as readonly string[]).includes(useSorter().phase);

  const confirmRevert = (card: CalibrationHistoryCard, date: string) =>
    Alert.alert(
      t("calibration.history.revertTitle"),
      t("calibration.history.revertDescription", { part: card.title, date }),
      [
        { text: t("common.cancel"), style: "cancel" },
        { text: t("calibration.history.revert"), style: "destructive", onPress: () => revert(card.guid) },
      ],
    );

  return (
    <Screen
      onRefresh={() => query.refetch()}
      header={<PageHeader title={t("calibration.saved.history")} subtitle={device?.name} onBack={() => router.back()} />}
    >
      <SegmentedControl
        options={CALIBRATION_HISTORY_KINDS.map((value) => ({ value, label: t(`calibration.history.kinds.${value}`) }))}
        value={kind}
        onChange={setKind}
      />
      {query.isError && !cards ? (
        <QueryErrorState
          title={t("calibration.history.loadFailed")}
          error={query.error}
          onRetry={() => void query.refetch()}
          isRetrying={query.isRefetching}
        />
      ) : !cards ? (
        <ListSkeleton leading="none" hasSubtitle />
      ) : cards.length === 0 ? (
        <EmptyState
          icon="clock"
          title={t("calibration.history.emptyTitle")}
          description={t("calibration.history.emptyDescription")}
        />
      ) : (
        cards.map((card) => {
          const date = formatDateTime(card.createdAt, i18n.language);
          return (
            <Surface key={card.guid} style={{ gap: SPACING.sm }}>
              <View>
                <AppText weight="semibold" accessibilityRole="header">
                  {card.title}
                </AppText>
                <AppText size="xs" tone="secondary">
                  {date}
                </AppText>
              </View>
              {card.details.map((detail) => (
                <View key={detail.label} accessible style={{ flexDirection: "row", gap: SPACING.md }}>
                  <AppText size="sm" tone="secondary" style={{ flex: 2 }}>
                    {detail.label}
                  </AppText>
                  <AppText size="sm" style={{ flex: 3 }}>
                    {detail.value}
                  </AppText>
                </View>
              ))}
              <Button
                variant="secondary"
                icon="refresh"
                label={t("calibration.history.revert")}
                accessibilityLabel={t("calibration.history.revertLabel", { part: card.title, date })}
                disabled={isReverting || isSorterBusy}
                onPress={() => confirmRevert(card, date)}
              />
            </Surface>
          );
        })
      )}
    </Screen>
  );
}
