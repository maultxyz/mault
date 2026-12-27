import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { MobileListRow } from "@/components/mobile-list-row";
import { SkeletonStatus } from "@/components/skeleton-status";
import { TableSkeleton } from "@/components/table-skeleton";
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
import { accuracyReportQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { BusinessNextStep } from "@/features/business/components/business-next-step";
import { ReportFigures, ReportFiguresSkeleton } from "@/features/business/components/report-figures";
import { ReportToolbar } from "@/features/business/components/report-toolbar";
import { SpotCheckRunner } from "@/features/business/components/spot-check-runner";
import { StartCheckDialog } from "@/features/business/components/start-check-dialog";
import { StatusBadge } from "@/features/business/components/status-badge";
import { formatDateTime, formatPercent } from "@/features/business/lib/format";
import { useCollections } from "@/features/collections/api/use-collections";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  ACCURACY_CHECKS_SKELETON_COLUMNS,
  BUSINESS_TABLE_SKELETON_ROWS,
  REPORT_PAGE_STACK_CLASS,
} from "@/lib/constants/business";
import { MOBILE_LIST_CLASS } from "@/lib/constants/nav";
import type { AccuracyReportViewProps } from "@/lib/interfaces/business";
import { IconListCheck, IconTargetArrow } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PrivateLockIcon } from "@/components/private-lock-icon";
import { PrivateName } from "@/components/private-name";

export function AccuracyReportView({
  collectionGuid,
  checkGuid,
  onCollectionChange,
  onCheckChange,
}: AccuracyReportViewProps) {
  const { t } = useTranslation("business");
  const { access } = useBusinessAccess();
  const isMobile = useIsMobile();
  const { collections, activeCollection } = useCollections();
  const selectedGuid = collectionGuid ?? activeCollection?.guid ?? null;
  const selected = collections.find((c) => c.guid === selectedGuid);
  const {
    data: report,
    isLoading,
    isError,
    refetch,
  } = useQuery(
    accuracyReportQueryOptions(selectedGuid, null),
  );
  const [startOpen, setStartOpen] = useState(false);

  if (checkGuid) {
    return <SpotCheckRunner guid={checkGuid} onClose={() => onCheckChange(null)} />;
  }

  const stats = report?.stats;
  const rate = (value: number) =>
    stats && stats.cardCount ? formatPercent(value / stats.cardCount) : "-";

  const openCheck = report?.checks.find((check) => check.status === "open");
  const canStart = !!selected && !access?.isLocked && !!stats?.cardCount;

  return (
    <div className={REPORT_PAGE_STACK_CLASS}>
      <ReportToolbar
        leading={
          <Select
            value={selectedGuid ?? ""}
            onValueChange={(value) => value && onCollectionChange(value)}
          >
            <SelectTrigger className="w-full md:w-56" aria-label={t("table.collection")}>
              <SelectValue>
                <PrivateName name={selected?.name ?? t("intake.chooseCollection")} isPrivate={selected?.isPrivate} />
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {collections.map((collection) => (
                <SelectItem key={collection.guid} value={collection.guid}>
                  {collection.name}
                  <PrivateLockIcon isPrivate={collection.isPrivate} />
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
        action={
          <Button disabled={!canStart} onClick={() => setStartOpen(true)}>
            <IconListCheck />
            {t("accuracy.startButton")}
          </Button>
        }
      />

      {!selectedGuid ? (
        <EmptyState icon={IconTargetArrow} title={t("accuracy.pickCollection")} />
      ) : isError && !report ? (
        <LoadErrorCallout
          message={t("errors.loadFailed")}
          onRetry={() => void refetch()}
        />
      ) : isLoading || !report || !stats ? (
        <SkeletonStatus className={REPORT_PAGE_STACK_CLASS}>
          <ReportFiguresSkeleton tiles={6} />
          <TableSkeleton
            columns={ACCURACY_CHECKS_SKELETON_COLUMNS}
            rows={BUSINESS_TABLE_SKELETON_ROWS}
          />
        </SkeletonStatus>
      ) : stats.cardCount === 0 && report.checks.length === 0 ? (
        <EmptyState
          icon={IconTargetArrow}
          title={t("accuracy.noCards")}
          description={t("accuracy.noCardsDescription")}
        />
      ) : (
        <>
          <ReportFigures
            heading={t("accuracy.batchHeading")}
            tiles={[
              { key: "cards", tone: "cards", label: t("accuracy.stats.cards"), value: stats.cardCount },
              {
                key: "corrected",
                tone: "special",
                label: t("accuracy.stats.corrected"),
                value: stats.corrected,
                detail: rate(stats.corrected),
              },
              {
                key: "low",
                tone: stats.lowConfidence > 0 ? "attention" : undefined,
                label: t("accuracy.stats.lowConfidence"),
                value: stats.lowConfidence,
                detail: rate(stats.lowConfidence),
              },
              {
                key: "alternatives",
                tone: "cards",
                label: t("accuracy.stats.alternatives"),
                value: stats.withAlternatives,
                detail: rate(stats.withAlternatives),
              },
              {
                key: "reviewed",
                tone: "cards",
                label: t("accuracy.stats.reviewed"),
                value: stats.reviewed,
                detail: rate(stats.reviewed),
              },
              {
                key: "unmatched",
                tone: stats.unmatched > 0 ? "attention" : undefined,
                label: t("accuracy.stats.unmatched"),
                value: stats.unmatched,
              },
            ]}
          />
          {openCheck && (
            <BusinessNextStep
              icon={IconListCheck}
              title={t("accuracy.unfinished.title")}
              description={t("accuracy.unfinished.description", {
                checked: openCheck.checked,
                total: openCheck.sampleSize,
                date: formatDateTime(openCheck.createdAt),
              })}
              actions={
                <Button variant="outline" onClick={() => onCheckChange(openCheck.guid)}>
                  {t("accuracy.unfinished.action")}
                </Button>
              }
            />
          )}
          <h2 className="sr-only">{t("accuracy.checks")}</h2>
          {report.checks.length === 0 ? (
            <EmptyState
              icon={IconListCheck}
              title={t("accuracy.noChecks")}
              description={t("accuracy.noChecksDescription")}
              action={
                <Button variant="outline" disabled={!canStart} onClick={() => setStartOpen(true)}>
                  {t("accuracy.startButton")}
                </Button>
              }
            />
          ) : isMobile ? (
            <div className={MOBILE_LIST_CLASS}>
              {report.checks.map((check) => (
                <MobileListRow
                  key={check.guid}
                  label={formatDateTime(check.createdAt)}
                  description={t("accuracy.checkRowSubtitle", {
                    person: check.createdByName ?? "-",
                    checked: check.checked,
                    total: check.sampleSize,
                    estimate: formatPercent(check.estimate?.accuracy),
                    range: check.estimate
                      ? `${formatPercent(check.estimate.low)} - ${formatPercent(check.estimate.high)}`
                      : "-",
                  })}
                  trailing={<StatusBadge status={check.status} />}
                  onClick={() => onCheckChange(check.guid)}
                />
              ))}
            </div>
          ) : (
            <div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("table.date")}</TableHead>
                    <TableHead>{t("table.person")}</TableHead>
                    <TableHead className="text-right">{t("accuracy.checked")}</TableHead>
                    <TableHead className="text-right">{t("accuracy.estimate")}</TableHead>
                    <TableHead>{t("accuracy.range")}</TableHead>
                    <TableHead>
                      <span className="sr-only">{t("table.status")}</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.checks.map((check) => (
                    <TableRow
                      key={check.guid}
                      className="cursor-pointer"
                      onClick={() => onCheckChange(check.guid)}
                    >
                      <TableCell>
                        <button
                          type="button"
                          className="rounded-sm text-left hover:underline"
                          onClick={(e) => {
                            e.stopPropagation();
                            onCheckChange(check.guid);
                          }}
                        >
                          {formatDateTime(check.createdAt)}
                        </button>
                      </TableCell>
                      <TableCell className="max-w-40 truncate">
                        {check.createdByName ?? "-"}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {check.checked}/{check.sampleSize}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatPercent(check.estimate?.accuracy)}
                      </TableCell>
                      <TableCell className="tabular-nums text-foreground/70">
                        {check.estimate
                          ? `${formatPercent(check.estimate.low)} - ${formatPercent(check.estimate.high)}`
                          : "-"}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={check.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </>
      )}

      {selected && (
        <StartCheckDialog
          collectionGuid={selected.guid}
          collectionName={selected.name}
          open={startOpen}
          onOpenChange={setStartOpen}
          onStarted={onCheckChange}
        />
      )}
    </div>
  );
}
