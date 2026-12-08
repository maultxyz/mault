import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LoadErrorCallout } from "@/components/load-error-callout";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import {
  clearScanTiming,
  scanTimingReportOptions,
} from "@/features/scanner/api/scan-timings";
import {
  formatScanTimingDuration,
  scanTimingCards,
  scanTimingLatencyRows,
  scanTimingStageRows,
  scanTimingTextReport,
} from "@/features/scanner/lib/scan-timing-report";
import { downloadBlob } from "@/lib/download";
import type {
  ScanTimingCardProps,
  ScanTimingReportProps,
  ScanTimingTableProps,
} from "@/lib/interfaces/scan-timing";
import { appLocale } from "@/lib/format";

function TimingTable({ title, headers, rows }: ScanTimingTableProps) {
  return (
    <div
      role="region"
      aria-label={title}
      className="max-w-full overflow-x-auto"
    >
      <Table>
        <caption className="sr-only">{title}</caption>
        <TableHeader>
          <TableRow>
            {headers.map((header) => (
              <TableHead key={header}>{header}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, i) => (
            <TableRow key={i}>
              {row.map((cell, j) => (
                <TableCell key={j}>{cell}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function TimingCard({ record, number }: ScanTimingCardProps) {
  const { t } = useTranslation("settings");
  const [expanded, setExpanded] = useState(false);
  return (
    <details
      className="rounded-md border p-3"
      onToggle={(event) => setExpanded(event.currentTarget.open)}
    >
      <summary className="cursor-pointer text-sm">
        {t("timing.card")} {number} ·{" "}
        {t(`timing.outcomes.${record.outcome}`, {
          defaultValue: record.outcome,
        })}{" "}
        · {t("timing.bin")} {record.binNumber ?? "-"} ·{" "}
        {formatScanTimingDuration(record.totalMs)}
      </summary>
      {expanded && (
        <div className="mt-3 space-y-3">
          <p className="text-xs text-foreground/70">
            {new Date(record.recordedAt).toLocaleString(appLocale())} ·{" "}
            {t(`timing.origins.${record.origin}`)}
          </p>
          <p className="text-sm">
            {t("timing.sortedAtMs")}:{" "}
            {formatScanTimingDuration(record.sortedAtMs)}
          </p>
          <p className="break-all text-xs text-foreground/70">
            {t("timing.scan")}: {record.scanId ?? record.traceId}
          </p>
          <TimingTable
            title={t("timing.cardTimeline")}
            headers={["stage", "start", "duration", "result"].map((key) =>
              t(`timing.${key}`),
            )}
            rows={record.spans
              .slice()
              .sort((a, b) => a.startMs - b.startMs)
              .map((span) => [
                t(`timing.stages.${span.stage}`),
                formatScanTimingDuration(span.startMs),
                formatScanTimingDuration(span.durationMs),
                t(`timing.outcomes.${span.outcome}`),
              ])}
          />
          {!!record.pendingStages.length && (
            <p className="text-sm">
              {t("timing.pending")}:{" "}
              {record.pendingStages
                .map((stage) => t(`timing.stages.${stage}`))
                .join(", ")}
            </p>
          )}
          {record.truncated && (
            <p className="text-sm">{t("timing.truncated")}</p>
          )}
        </div>
      )}
    </details>
  );
}

export function ScanTimingReport({ orgId }: ScanTimingReportProps) {
  const { t } = useTranslation("settings");
  const queryClient = useQueryClient();
  const options = scanTimingReportOptions(orgId);
  const query = useQuery(options);
  const [sessionId, setSessionId] = useState("");
  const [visibleCount, setVisibleCount] = useState(20);
  const clearing = useMutation({
    mutationFn: () => clearScanTiming(orgId),
    onSuccess: (state) => queryClient.setQueryData(options.queryKey, state),
  });
  if (query.isPending) return <Skeleton className="h-40 w-full" />;
  if (query.isError)
    return (
      <LoadErrorCallout
        message={t("timing.loadFailed")}
        onRetry={() => void query.refetch()}
      />
    );
  const data = query.data;
  const sessions = [
    ...new Set(data.records.map((record) => record.sessionId)),
  ].reverse();
  const selectedSession = sessions.includes(sessionId)
    ? sessionId
    : sessions[0];
  const records = data.records.filter(
    (record) => record.sessionId === selectedSession,
  );
  const cards = scanTimingCards(records);
  const translate = (key: string) => t(key);
  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          {t("timing.refresh")}
        </Button>
        <Button
          variant="outline"
          disabled={!records.length}
          onClick={() =>
            downloadBlob(
              new Blob([scanTimingTextReport(records, translate)], {
                type: "text/plain;charset=utf-8",
              }),
              "mault-scan-timing.txt",
            )
          }
        >
          {t("timing.download")}
        </Button>
        <Button
          variant="outline"
          disabled={!data.records.length || clearing.isPending}
          onClick={() => clearing.mutate()}
        >
          {t("timing.clear")}
        </Button>
      </div>
      {clearing.isError && (
        <p role="alert" className="text-sm">
          {t("timing.clearFailed")}
        </p>
      )}
      <p className="text-xs text-foreground/70">
        {t("timing.retention", { count: data.limit })}
      </p>
      {data.droppedRecords > 0 && (
        <p className="text-xs text-foreground/70">
          {t("timing.dropped", { count: data.droppedRecords })}
        </p>
      )}
      {!records.length ? (
        <p role="status" className="text-sm">
          {t("timing.empty")}
        </p>
      ) : (
        <>
          <label className="flex flex-col gap-1 text-sm">
            {t("timing.session")}
            <select
              className="rounded-md border bg-background p-2"
              value={selectedSession}
              onChange={(event) => {
                setSessionId(event.target.value);
                setVisibleCount(20);
              }}
            >
              {sessions.map((id) => {
                const first = data.records.find(
                  (record) => record.sessionId === id,
                )!;
                return (
                  <option key={id} value={id}>
                    {new Date(first.startedAt).toLocaleString(appLocale())} ·{" "}
                    {t(`timing.sources.${first.source}`)}
                  </option>
                );
              })}
            </select>
          </label>
          <p role="status" className="text-sm">
            {t("timing.recorded", {
              cards: cards.length,
              records: records.length,
            })}
          </p>
          <TimingTable
            title={t("timing.latency")}
            headers={[
              "measurement",
              "cards",
              "average",
              "median",
              "p95",
              "slowest",
            ].map((key) => t(`timing.${key}`))}
            rows={scanTimingLatencyRows(records, translate)}
          />
          <TimingTable
            title={t("timing.stageSummary")}
            headers={[
              "stage",
              "cards",
              "calls",
              "average",
              "p95",
              "slowest",
            ].map((key) => t(`timing.${key}`))}
            rows={scanTimingStageRows(records, translate)}
          />
          <p className="text-xs text-foreground/70">{t("timing.overlap")}</p>
          <h3 className="text-sm font-medium">{t("timing.cardDetails")}</h3>
          {records
            .slice(-visibleCount)
            .reverse()
            .map((record, i) => (
              <TimingCard
                key={record.traceId}
                record={record}
                number={records.length - i}
              />
            ))}
          {records.length > visibleCount && (
            <Button
              variant="outline"
              onClick={() => setVisibleCount((count) => count + 20)}
            >
              {t("timing.showMore")}
            </Button>
          )}
        </>
      )}
    </div>
  );
}
