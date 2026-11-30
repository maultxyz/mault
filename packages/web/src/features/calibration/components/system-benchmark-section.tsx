import { SettingsSection } from "@/components/settings-section";
import { Button } from "@/components/ui/button";
import { useSystemBenchmark } from "@/features/calibration/api/use-system-benchmark";
import { SystemBenchmarkResults } from "@/features/calibration/components/system-benchmark-results";
import { copyWithToast } from "@/lib/clipboard";
import { formatSystemBenchmarkReport } from "@magic-vault/shared";
import { IconCopy, IconGauge } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function SystemBenchmarkSection() {
  const { t } = useTranslation("calibration");
  const { runBenchmark, isRunning, hasFailed, currentStep, report } =
    useSystemBenchmark();

  const copyResults = () => {
    if (!report) return;
    void copyWithToast(
      formatSystemBenchmarkReport(report),
      t("systemBenchmark.copied"),
      t("systemBenchmark.copyFailed"),
    );
  };

  return (
    <SettingsSection
      heading={t("systemBenchmark.heading")}
      description={t("systemBenchmark.description")}
    >
      <div className="flex flex-col gap-3 max-w-2xl">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button onClick={runBenchmark} disabled={isRunning}>
            <IconGauge />
            {isRunning
              ? t("systemBenchmark.running")
              : report
                ? t("systemBenchmark.runAgain")
                : t("systemBenchmark.run")}
          </Button>
          {report && !isRunning && (
            <Button variant="outline" onClick={copyResults}>
              <IconCopy />
              {t("systemBenchmark.copy")}
            </Button>
          )}
        </div>
        <p role="status" className="text-xs text-foreground/70">
          {isRunning && currentStep
            ? t(`systemBenchmark.steps.${currentStep}`)
            : t("systemBenchmark.privacyNote")}
        </p>
        {hasFailed && !isRunning && (
          <p role="alert" className="text-sm text-destructive">
            {t("systemBenchmark.failed")}
          </p>
        )}
        {report && !isRunning && <SystemBenchmarkResults report={report} />}
      </div>
    </SettingsSection>
  );
}
