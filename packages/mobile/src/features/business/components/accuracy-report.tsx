import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { OptionSheet } from "@/components/ui/option-sheet";
import { Pill } from "@/components/ui/pill";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { SectionHeader } from "@/components/ui/section-header";
import { SelectField } from "@/components/ui/select-field";
import { StatGroup } from "@/components/ui/stat-group";
import { StatTile } from "@/components/ui/stat-tile";
import { accuracyReportQueryOptions } from "@/features/business/api/accuracy";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { AccuracyReportSkeleton } from "@/features/business/components/accuracy-skeletons";
import { formatAccuracyPercent, formatAccuracyRange } from "@/features/business/lib/accuracy-format";
import { useScanTarget } from "@/features/collections/api/use-scan-target";
import { useActiveOrgId } from "@/hooks/use-org";
import { formatDateTime } from "@/lib/dates";
import {
  ACCURACY_STATUS_TONES,
  BUSINESS_ACCURACY_CHECK_PATH,
  BUSINESS_ACCURACY_QUERY_KEY,
  BUSINESS_ACCURACY_START_PATH,
} from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import type { BusinessHubPageProps } from "@/lib/interfaces/business";

export function AccuracyReport({ header }: BusinessHubPageProps) {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  const params = useLocalSearchParams<{ collectionGuid?: string }>();
  const { collection: scanTargetCollection, collections, collectionsQuery } = useScanTarget();
  const access = useQuery(businessAccessQueryOptions(orgId));
  const [chosenGuid, setChosenGuid] = useState<string | null>(null);
  const [isPickingCollection, setIsPickingCollection] = useState(false);
  const selectedGuid = chosenGuid ?? params.collectionGuid ?? scanTargetCollection?.guid ?? null;
  const selected = collections.find((candidate) => candidate.guid === selectedGuid) ?? null;
  const report = useQuery(accuracyReportQueryOptions(selected?.guid ?? null));
  const stats = report.data?.stats;
  const locale = i18n.language;
  const rate = (value: number) => (stats?.cardCount ? formatAccuracyPercent(value / stats.cardCount, locale) : undefined);
  const canStart = !!selected && !!stats?.cardCount && !!access.data && !access.data.isLocked;

  return (
    <Screen
      onRefresh={() => queryClient.invalidateQueries({ queryKey: BUSINESS_ACCURACY_QUERY_KEY })}
      header={header}
      footer={
        <Button
          size="lg"
          icon="checkAll"
          label={t("business.accuracy.startButton")}
          disabled={!canStart}
          onPress={() => {
            if (selected) router.push({ pathname: BUSINESS_ACCURACY_START_PATH, params: { collectionGuid: selected.guid } });
          }}
        />
      }
    >
      {access.data?.isLocked ? (
        <Callout tone="info" title={t("business.locked")} description={t("business.lockedDescription")} />
      ) : null}
      {collectionsQuery.isError && collections.length === 0 ? (
        <QueryErrorState
          error={collectionsQuery.error}
          onRetry={() => void collectionsQuery.refetch()}
          isRetrying={collectionsQuery.isFetching}
        />
      ) : collectionsQuery.isPending ? (
        <AccuracyReportSkeleton />
      ) : (
        <>
          <SelectField
            label={t("business.accuracy.collection")}
            value={selected?.name ?? null}
            placeholder={t("business.accuracy.pickCollection")}
            onPress={() => setIsPickingCollection(true)}
          />
          {!selected ? (
            <EmptyState icon="collections" title={t("business.accuracy.pickCollection")} />
          ) : report.isError && !report.data ? (
            <QueryErrorState
              title={t("business.accuracy.loadFailed")}
              error={report.error}
              onRetry={() => void report.refetch()}
              isRetrying={report.isFetching}
            />
          ) : !report.data || !stats ? (
            <AccuracyReportSkeleton />
          ) : (
            <>
              <StatGroup heading={t("business.accuracy.batchHeading")}>
                <StatTile tone="cards" label={t("business.accuracy.stats.cards")} value={String(stats.cardCount)} />
                <StatTile
                  tone="special"
                  label={t("business.accuracy.stats.corrected")}
                  value={String(stats.corrected)}
                  hint={rate(stats.corrected)}
                />
                <StatTile
                  tone={stats.lowConfidence > 0 ? "attention" : undefined}
                  label={t("business.accuracy.stats.lowConfidence")}
                  value={String(stats.lowConfidence)}
                  hint={rate(stats.lowConfidence)}
                />
                <StatTile
                  tone="cards"
                  label={t("business.accuracy.stats.alternatives")}
                  value={String(stats.withAlternatives)}
                  hint={rate(stats.withAlternatives)}
                />
                <StatTile
                  tone="cards"
                  label={t("business.accuracy.stats.reviewed")}
                  value={String(stats.reviewed)}
                  hint={rate(stats.reviewed)}
                />
                <StatTile tone={stats.unmatched > 0 ? "attention" : undefined} label={t("business.accuracy.stats.unmatched")} value={String(stats.unmatched)} />
              </StatGroup>
              <AppText size="xs" tone="secondary">
                {t("business.accuracy.statsNote")}
              </AppText>
              <View style={{ gap: SPACING.sm }}>
                <SectionHeader title={t("business.accuracy.checks")} />
                {report.data.checks.length === 0 ? (
                  <EmptyState
                    icon="checkAll"
                    title={t("business.accuracy.noChecks")}
                    description={t("business.accuracy.noChecksDescription")}
                  />
                ) : (
                  <ListGroup>
                    {report.data.checks.map((check) => (
                      <ListRow
                        key={check.guid}
                        title={formatDateTime(check.createdAt, locale)}
                        subtitle={t("business.accuracy.checkRowSubtitle", {
                          person: check.createdByName ?? t("business.accuracy.unknownPerson"),
                          checked: check.checked,
                          total: check.sampleSize,
                          estimate: formatAccuracyPercent(check.estimate?.accuracy, locale),
                          range: formatAccuracyRange(check.estimate, locale),
                        })}
                        subtitleNumberOfLines={2}
                        right={
                          <Pill
                            label={t(`business.accuracy.status.${check.status}`)}
                            tone={ACCURACY_STATUS_TONES[check.status]}
                          />
                        }
                        onPress={() => router.push({ pathname: BUSINESS_ACCURACY_CHECK_PATH, params: { guid: check.guid } })}
                      />
                    ))}
                  </ListGroup>
                )}
              </View>
            </>
          )}
        </>
      )}
      <OptionSheet
        visible={isPickingCollection}
        title={t("business.accuracy.collection")}
        options={collections.map((candidate) => ({ value: candidate.guid, label: candidate.name }))}
        selected={selected ? [selected.guid] : []}
        onSelect={(value) => {
          setChosenGuid(value);
          setIsPickingCollection(false);
        }}
        onClose={() => setIsPickingCollection(false)}
      />
    </Screen>
  );
}
