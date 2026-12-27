import { Callout } from "@/components/callout";
import { EmptyState } from "@/components/empty-state";
import { ListPagination } from "@/components/list-pagination";
import { SkeletonStatus } from "@/components/skeleton-status";
import { TableSkeleton } from "@/components/table-skeleton";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  activityQueryOptions,
  staffReportQueryOptions,
} from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { ReportFigures, ReportFiguresSkeleton } from "@/features/business/components/report-figures";
import { ReportRangeControl } from "@/features/business/components/report-range-control";
import { ReportToolbar } from "@/features/business/components/report-toolbar";
import { ActivityPhoneList, StaffPhoneList } from "@/features/business/components/staff-report-phone-lists";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { formatDateTime, formatPercent } from "@/features/business/lib/format";
import {
  ACTIVITY_ALL_FILTER,
  BUSINESS_TABLE_SKELETON_ROWS,
  REPORT_PAGE_STACK_CLASS,
  STAFF_ACTIVITY_SKELETON_COLUMNS,
  STAFF_THROUGHPUT_SKELETON_COLUMNS,
} from "@/lib/constants/business";
import type { StaffReportViewProps } from "@/lib/interfaces/business";
import {
  ACTIVITY_ACTION_KEYS,
  ACTIVITY_ACTIONS,
  STATS_RANGES,
  type ActivityAction,
} from "@magic-vault/shared";
import {
  IconHistory,
  IconListCheck,
  IconLock,
  IconPencil,
  IconScan,
  IconTargetArrow,
  IconUsers,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { appLocale } from "@/lib/format";
import { MOBILE_SCAN_PATH } from "@/lib/constants/nav";
import { toServerPagination } from "@/lib/pagination";
import { Link } from "react-router-dom";

export function StaffReportView({ range, onRangeChange }: StaffReportViewProps) {
  const { t } = useTranslation("business");
  const { orgId, access } = useBusinessAccess();
  const isMobile = useIsMobile();
  const [page, setPage] = useState(1);
  const [user, setUser] = useState<string | null>(null);
  const [action, setAction] = useState<ActivityAction | null>(null);
  const allowed = access?.canViewActivity ?? false;
  const {
    data: staff,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    ...staffReportQueryOptions(orgId, range),
    enabled: !!orgId && allowed,
  });
  const {
    data: activity,
    isError: isActivityError,
    refetch: refetchActivity,
  } = useQuery({
    ...activityQueryOptions(orgId, page, user, action),
    enabled: !!orgId && allowed,
  });

  if (access && !allowed) {
    return (
      <Callout variant="info" icon={IconLock}>
        {t("reports.staff.noAccess")}
      </Callout>
    );
  }

  const rows = staff?.rows ?? [];
  const scanCount = rows.reduce((total, row) => total + row.scans, 0);
  const matchedCount = rows.reduce((total, row) => total + row.matched, 0);

  return (
    <div className={REPORT_PAGE_STACK_CLASS}>
      <ReportToolbar
        filters={<ReportRangeControl ranges={STATS_RANGES} value={range} onChange={onRangeChange} />}
      />
      {isError && !staff ? (
        <LoadErrorCallout
          message={t("errors.loadFailed")}
          onRetry={() => void refetch()}
        />
      ) : isLoading || !staff ? (
        <SkeletonStatus className={REPORT_PAGE_STACK_CLASS}>
          <ReportFiguresSkeleton tiles={4} />
          <TableSkeleton columns={STAFF_THROUGHPUT_SKELETON_COLUMNS} rows={4} />
        </SkeletonStatus>
      ) : staff.rows.length === 0 ? (
        <EmptyState
          size="compact"
          icon={IconUsers}
          title={t("reports.staff.empty")}
          description={t("reports.staff.emptyDescription")}
          action={
            <Button variant="outline" nativeButton={false} render={<Link to={MOBILE_SCAN_PATH} />}>
              {t("reports.staff.emptyAction")}
            </Button>
          }
        />
      ) : (
        <>
          <ReportFigures
            heading={t("reports.staff.throughput")}
            tiles={[
              {
                key: "scans",
                icon: IconScan,
                tone: "activity",
                label: t("table.scans"),
                value: scanCount,
              },
              {
                key: "matched",
                icon: IconTargetArrow,
                tone: "cards",
                label: t("table.matchRate"),
                value: formatPercent(scanCount ? matchedCount / scanCount : null),
              },
              {
                key: "corrected",
                icon: IconPencil,
                tone: "special",
                label: t("table.corrected"),
                value: rows.reduce((total, row) => total + row.corrected, 0),
              },
              {
                key: "actions",
                icon: IconListCheck,
                tone: "cards",
                label: t("table.actions"),
                value: rows.reduce((total, row) => total + row.actions, 0),
              },
            ]}
          />
          {isMobile ? (
            <StaffPhoneList rows={rows} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("table.person")}</TableHead>
                  <TableHead className="text-right">{t("table.scans")}</TableHead>
                  <TableHead className="text-right">{t("table.matchRate")}</TableHead>
                  <TableHead className="text-right">{t("table.corrected")}</TableHead>
                  <TableHead className="text-right">{t("table.actions")}</TableHead>
                  <TableHead>{t("table.lastScan")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.userId}>
                    <TableCell className="max-w-48 truncate font-medium">
                      {row.userName}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {row.scans.toLocaleString(appLocale())}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatPercent(row.scans ? row.matched / row.scans : null)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {row.corrected.toLocaleString(appLocale())}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {row.actions.toLocaleString(appLocale())}
                    </TableCell>
                    <TableCell className="text-foreground/70">
                      {formatDateTime(row.lastScanAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </>
      )}

      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="font-heading text-sm font-semibold">
          {t("reports.staff.activity")}
        </h2>
        <div className="flex flex-wrap gap-2 max-md:w-full">
          <Select
            value={user ?? ACTIVITY_ALL_FILTER}
            onValueChange={(value) => {
              setUser(!value || value === ACTIVITY_ALL_FILTER ? null : value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-44 max-md:flex-1" aria-label={t("reports.staff.filterUser")}>
              <SelectValue>
                {rows.find((row) => row.userId === user)?.userName ??
                  t("reports.staff.allPeople")}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ACTIVITY_ALL_FILTER}>
                {t("reports.staff.allPeople")}
              </SelectItem>
              {rows.map((row) => (
                <SelectItem key={row.userId} value={row.userId}>
                  {row.userName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={action ?? ACTIVITY_ALL_FILTER}
            onValueChange={(value) => {
              setAction(
                !value || value === ACTIVITY_ALL_FILTER
                  ? null
                  : (value as ActivityAction),
              );
              setPage(1);
            }}
          >
            <SelectTrigger className="w-52 max-md:flex-1" aria-label={t("reports.staff.filterAction")}>
              <SelectValue>
                {action
                  ? t(`activity.labels.${ACTIVITY_ACTION_KEYS[action]}`)
                  : t("reports.staff.allActions")}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ACTIVITY_ALL_FILTER}>
                {t("reports.staff.allActions")}
              </SelectItem>
              {ACTIVITY_ACTIONS.map((key) => (
                <SelectItem key={key} value={key}>
                  {t(`activity.labels.${ACTIVITY_ACTION_KEYS[key]}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {isActivityError && !activity ? (
        <LoadErrorCallout
          message={t("errors.loadFailed")}
          onRetry={() => void refetchActivity()}
        />
      ) : !activity ? (
        <SkeletonStatus>
          <TableSkeleton
            columns={STAFF_ACTIVITY_SKELETON_COLUMNS}
            rows={BUSINESS_TABLE_SKELETON_ROWS}
          />
        </SkeletonStatus>
      ) : activity.entries.length === 0 ? (
        <EmptyState
          size="compact"
          icon={IconHistory}
          title={t("reports.staff.noActivity")}
          description={t("reports.staff.noActivityDescription")}
        />
      ) : (
        <>
          {isMobile ? (
            <ActivityPhoneList entries={activity.entries} />
          ) : (
            <div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("table.date")}</TableHead>
                    <TableHead>{t("table.person")}</TableHead>
                    <TableHead>{t("table.event")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activity.entries.map((entry) => (
                    <TableRow key={entry.guid}>
                      <TableCell className="text-foreground/70">
                        {formatDateTime(entry.createdAt)}
                      </TableCell>
                      <TableCell className="max-w-40 truncate">
                        {entry.userName ?? "-"}
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        {t(`activity.messages.${ACTIVITY_ACTION_KEYS[entry.action]}`, {
                          ...entry.details,
                          summary: entry.summary ?? "",
                        })}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          <ListPagination
            alignsEnd
            pagination={toServerPagination({ ...activity, items: activity.entries }, setPage)}
            compact={isMobile}
          />
        </>
      )}
    </div>
  );
}
