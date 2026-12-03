import {
  scanTimingStatistics,
  summarizeScanTimingStages,
  type ScanTimingRecord,
} from "@magic-vault/shared";

export function formatScanTimingDuration(value: number | null | undefined) {
  if (value == null) return "-";
  return value < 1_000
    ? `${value.toFixed(1)} ms`
    : `${(value / 1_000).toFixed(3)} s`;
}

export function scanTimingCards(records: readonly ScanTimingRecord[]) {
  return records.filter((record) => record.scanId || record.sortedAtMs != null);
}

export function scanTimingLatencyRows(
  records: readonly ScanTimingRecord[],
  translate: (key: string) => string,
) {
  const cards = scanTimingCards(records);
  return (["sortedAtMs", "totalMs"] as const).flatMap((key) => {
    const stats = scanTimingStatistics(
      cards.flatMap((record) => (record[key] == null ? [] : [record[key]])),
    );
    return stats
      ? [
          [
            translate(`timing.${key}`),
            stats.count,
            formatScanTimingDuration(stats.average),
            formatScanTimingDuration(stats.median),
            formatScanTimingDuration(stats.p95),
            formatScanTimingDuration(stats.maximum),
          ],
        ]
      : [];
  });
}

export function scanTimingStageRows(
  records: readonly ScanTimingRecord[],
  translate: (key: string) => string,
) {
  return summarizeScanTimingStages(scanTimingCards(records)).map((stage) => [
    translate(`timing.stages.${stage.stage}`),
    stage.count,
    stage.calls,
    formatScanTimingDuration(stage.average),
    formatScanTimingDuration(stage.p95),
    formatScanTimingDuration(stage.maximum),
  ]);
}

export function scanTimingTextReport(
  records: readonly ScanTimingRecord[],
  translate: (key: string) => string,
) {
  const lines = [
    translate("timing.reportTitle"),
    `${translate("timing.cards")}: ${scanTimingCards(records).length}`,
    "",
  ];
  const table = (headers: string[], rows: (string | number)[][]) => {
    const widths = headers.map((header, i) =>
      Math.max(header.length, ...rows.map((row) => String(row[i]).length)),
    );
    const render = (row: (string | number)[]) =>
      row.map((cell, i) => String(cell).padEnd(widths[i])).join("  ");
    lines.push(
      render(headers),
      render(widths.map((width) => "-".repeat(width))),
      ...rows.map(render),
      "",
    );
  };
  table(
    ["measurement", "cards", "average", "median", "p95", "slowest"].map((key) =>
      translate(`timing.${key}`),
    ),
    scanTimingLatencyRows(records, translate),
  );
  table(
    ["stage", "cards", "calls", "average", "p95", "slowest"].map((key) =>
      translate(`timing.${key}`),
    ),
    scanTimingStageRows(records, translate),
  );
  records.forEach((record, i) => {
    lines.push(
      `${translate("timing.card")} ${i + 1} | ${translate(`timing.outcomes.${record.outcome}`)} | ${translate("timing.bin")} ${record.binNumber ?? "-"} | ${new Date(record.recordedAt).toISOString()}`,
    );
    lines.push(
      `${translate("timing.sortedAtMs")}: ${formatScanTimingDuration(record.sortedAtMs)} | ${translate("timing.totalMs")}: ${formatScanTimingDuration(record.totalMs)}`,
    );
    lines.push(
      `${translate("timing.origin")}: ${translate(`timing.origins.${record.origin}`)} | ${translate("timing.scan")}: ${record.scanId ?? record.traceId}`,
    );
    table(
      ["stage", "start", "duration", "result"].map((key) =>
        translate(`timing.${key}`),
      ),
      record.spans
        .slice()
        .sort((a, b) => a.startMs - b.startMs)
        .map((span) => [
          translate(`timing.stages.${span.stage}`),
          formatScanTimingDuration(span.startMs),
          formatScanTimingDuration(span.durationMs),
          translate(`timing.outcomes.${span.outcome}`),
        ]),
    );
    if (record.pendingStages.length)
      lines.push(
        `${translate("timing.pending")}: ${record.pendingStages.map((stage) => translate(`timing.stages.${stage}`)).join(", ")}`,
      );
    if (record.truncated) lines.push(translate("timing.truncated"));
  });
  return lines.join("\n");
}
