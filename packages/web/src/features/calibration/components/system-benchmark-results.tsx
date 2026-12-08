import { Callout } from "@/components/callout";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  SYSTEM_BENCHMARK_FINDING_ICONS,
  SYSTEM_BENCHMARK_RATING_BADGE_VARIANTS,
  SYSTEM_BENCHMARK_RESULTS_HEADING_ID,
} from "@/lib/constants/calibration";
import type { SystemBenchmarkResultsProps } from "@/lib/interfaces/calibration";
import {
  rateSystemBenchmarkStage,
  systemBenchmarkFindings,
} from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { appLocale } from "@/lib/format";

export function SystemBenchmarkResults({ report }: SystemBenchmarkResultsProps) {
  const { t } = useTranslation("calibration");
  const { device, server } = report;
  const unknown = t("systemBenchmark.facts.unknown");
  const backend =
    device.inferenceBackend === "wasmThreaded"
      ? t("systemBenchmark.facts.backends.wasmThreaded", {
          count: device.inferenceThreads ?? 0,
        })
      : t(`systemBenchmark.facts.backends.${device.inferenceBackend}`);

  return (
    <section
      aria-labelledby={SYSTEM_BENCHMARK_RESULTS_HEADING_ID}
      className="flex flex-col gap-3"
    >
      <h3
        id={SYSTEM_BENCHMARK_RESULTS_HEADING_ID}
        className="text-sm font-semibold"
      >
        {t("systemBenchmark.resultsHeading")}
      </h3>

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs">
        <dt className="text-foreground/70">{t("systemBenchmark.facts.cores")}</dt>
        <dd className="tabular-nums">{device.logicalCores ?? unknown}</dd>
        <dt className="text-foreground/70">{t("systemBenchmark.facts.memory")}</dt>
        <dd className="tabular-nums">
          {device.memoryGb != null
            ? t("systemBenchmark.facts.gigabytes", { value: device.memoryGb })
            : unknown}
        </dd>
        <dt className="text-foreground/70">{t("systemBenchmark.facts.runsOn")}</dt>
        <dd>{backend}</dd>
        {server && (
          <>
            <dt className="text-foreground/70">
              {t("systemBenchmark.facts.serverProcessor")}
            </dt>
            <dd className="tabular-nums">
              {server.cpuModel
                ? t("systemBenchmark.facts.coresWithModel", {
                    count: server.logicalCores,
                    model: server.cpuModel,
                  })
                : t("systemBenchmark.facts.coreCount", {
                    count: server.logicalCores,
                  })}
            </dd>
            <dt className="text-foreground/70">
              {t("systemBenchmark.facts.serverMemory")}
            </dt>
            <dd className="tabular-nums">
              {t("systemBenchmark.facts.memoryWithFree", {
                total: server.memoryGb,
                free: server.freeMemoryGb,
              })}
            </dd>
            <dt className="text-foreground/70">
              {t("systemBenchmark.facts.cardsLoaded")}
            </dt>
            <dd className="tabular-nums">
              {server.loadedCardCount.toLocaleString(appLocale())}
            </dd>
          </>
        )}
      </dl>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("systemBenchmark.columns.step")}</TableHead>
            <TableHead className="text-right">
              {t("systemBenchmark.columns.typical")}
            </TableHead>
            <TableHead className="text-right">
              {t("systemBenchmark.columns.firstRun")}
            </TableHead>
            <TableHead>{t("systemBenchmark.columns.rating")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {report.stages.map((stage) => {
            const rating = rateSystemBenchmarkStage(stage.stage, stage.typicalMs);
            return (
              <TableRow key={stage.stage}>
                <TableCell className="whitespace-normal">
                  <span className="block font-medium">
                    {t(`systemBenchmark.stages.${stage.stage}.name`)}
                  </span>
                  <span className="block text-xs text-foreground/70">
                    {t(`systemBenchmark.stages.${stage.stage}.description`)}
                  </span>
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {t("msValue", { value: stage.typicalMs })}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {t("msValue", { value: stage.firstRunMs })}
                </TableCell>
                <TableCell>
                  <Badge variant={SYSTEM_BENCHMARK_RATING_BADGE_VARIANTS[rating]}>
                    {t(`systemBenchmark.ratings.${rating}`)}
                  </Badge>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <div className="flex flex-col gap-2">
        {systemBenchmarkFindings(report).map((finding) => (
          <Callout
            key={finding.key}
            variant={finding.tone}
            icon={SYSTEM_BENCHMARK_FINDING_ICONS[finding.tone]}
            title={t(`systemBenchmark.findings.${finding.key}.title`)}
          >
            {t(`systemBenchmark.findings.${finding.key}.description`)}
          </Callout>
        ))}
      </div>
    </section>
  );
}
