import {
  ACTIVITY_ACTION_KEYS,
  ACTIVITY_ACTIONS,
  STATS_DEFAULT_RANGE,
  STATS_RANGES,
  type StatsRange,
} from "@magic-vault/shared";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { SectionHeader } from "@/components/ui/section-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { staffActivityQueryOptions, staffReportQueryOptions } from "@/features/business/api/business";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { OptionPickerField } from "@/features/business/components/option-picker-field";
import { StaffThroughputCard } from "@/features/business/components/staff-throughput-card";
import { useActiveOrgId } from "@/hooks/use-org";
import { BUSINESS_LIST_SKELETON_ROWS, STAFF_ACTIVITY_ALL } from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import { formatDateTime } from "@/lib/dates";

export default function StaffReportScreen() {
  const { t, i18n } = useTranslation();
  const orgId = useActiveOrgId();
  const access = useQuery(businessAccessQueryOptions(orgId));
  const canViewActivity = !!access.data?.canViewActivity;
  const [range, setRange] = useState<StatsRange>(STATS_DEFAULT_RANGE);
  const [userId, setUserId] = useState<string>(STAFF_ACTIVITY_ALL);
  const [actionFilter, setActionFilter] = useState<string>(STAFF_ACTIVITY_ALL);
  const action = ACTIVITY_ACTIONS.find((candidate) => candidate === actionFilter) ?? null;
  const staff = useQuery(staffReportQueryOptions(orgId, range, canViewActivity));
  const activity = useInfiniteQuery(
    staffActivityQueryOptions(orgId, userId === STAFF_ACTIVITY_ALL ? null : userId, action, canViewActivity),
  );
  const people = staff.data?.rows ?? [];
  const entries = activity.data?.pages.flatMap((page) => page.entries) ?? [];

  return (
    <Screen
      onRefresh={() => Promise.all([staff.refetch(), activity.refetch()])}
      header={
        <PageHeader
          title={t("business.views.staff")}
          subtitle={t("business.staff.description")}
          onBack={() => router.back()}
        />
      }
    >
      {access.data && !canViewActivity ? (
        <Callout tone="info" title={t("business.staff.noAccess")} />
      ) : (
        <>
          <View style={{ gap: SPACING.sm }}>
            <SectionHeader title={t("business.staff.throughput")} />
            <SegmentedControl<StatsRange>
              options={STATS_RANGES.map((value) => ({ value, label: t(`stats.controls.ranges.${value}`) }))}
              value={range}
              onChange={setRange}
            />
            {staff.isPending ? (
              <ListSkeleton rows={BUSINESS_LIST_SKELETON_ROWS} hasSubtitle />
            ) : staff.isError && !staff.data ? (
              <QueryErrorState error={staff.error} onRetry={() => void staff.refetch()} isRetrying={staff.isFetching} />
            ) : people.length === 0 ? (
              <EmptyState icon="users" title={t("business.staff.empty")} />
            ) : (
              people.map((row) => <StaffThroughputCard key={row.userId} row={row} />)
            )}
          </View>
          <View style={{ gap: SPACING.sm }}>
            <SectionHeader title={t("business.staff.activity")} />
            <OptionPickerField
              label={t("business.staff.filterUser")}
              placeholder={t("business.staff.allPeople")}
              options={[
                { value: STAFF_ACTIVITY_ALL, label: t("business.staff.allPeople") },
                ...people.map((row) => ({ value: row.userId, label: row.userName })),
              ]}
              selected={[userId]}
              onSelect={setUserId}
            />
            <OptionPickerField
              label={t("business.staff.filterAction")}
              placeholder={t("business.staff.allActions")}
              searchPlaceholder={t("business.staff.searchActions")}
              options={[
                { value: STAFF_ACTIVITY_ALL, label: t("business.staff.allActions") },
                ...ACTIVITY_ACTIONS.map((value) => ({
                  value,
                  label: t(`business.activity.labels.${ACTIVITY_ACTION_KEYS[value]}`),
                })),
              ]}
              selected={[actionFilter]}
              onSelect={setActionFilter}
            />
            {activity.isPending ? (
              <ListSkeleton rows={BUSINESS_LIST_SKELETON_ROWS} hasSubtitle />
            ) : activity.isError && !activity.data ? (
              <QueryErrorState
                error={activity.error}
                onRetry={() => void activity.refetch()}
                isRetrying={activity.isFetching}
              />
            ) : entries.length === 0 ? (
              <EmptyState icon="clock" title={t("business.staff.noActivity")} />
            ) : (
              <ListGroup>
                {entries.map((entry) => {
                  const message = t(`business.activity.messages.${ACTIVITY_ACTION_KEYS[entry.action]}`, {
                    ...entry.details,
                    summary: entry.summary ?? "",
                  });
                  return (
                    <ListRow
                      key={entry.guid}
                      title={t(`business.activity.labels.${ACTIVITY_ACTION_KEYS[entry.action]}`)}
                      subtitle={`${message}\n${[entry.userName, formatDateTime(entry.createdAt, i18n.language)]
                        .filter(Boolean)
                        .join(" · ")}`}
                      subtitleNumberOfLines={4}
                    />
                  );
                })}
              </ListGroup>
            )}
            {activity.hasNextPage ? (
              <Button
                variant="secondary"
                label={t("business.showMore")}
                loading={activity.isFetchingNextPage}
                onPress={() => void activity.fetchNextPage()}
              />
            ) : null}
          </View>
          {activity.data && entries.length > 0 ? (
            <AppText size="xs" tone="secondary" accessibilityLiveRegion="polite">
              {t("business.staff.shown", { shown: entries.length, total: activity.data.pages[0].total })}
            </AppText>
          ) : null}
        </>
      )}
    </Screen>
  );
}
