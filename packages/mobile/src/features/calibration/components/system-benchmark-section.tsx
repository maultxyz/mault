import * as Clipboard from "expo-clipboard";
import { formatSystemBenchmarkReport, rateSystemBenchmarkStage, systemBenchmarkFindings } from "@magic-vault/shared";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { Pill } from "@/components/ui/pill";
import { useToast } from "@/components/ui/toast-provider";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { Surface } from "@/components/ui/surface";
import { SYSTEM_BENCHMARK_RATING_PILL_TONES } from "@/lib/constants/calibration";
import { SPACING } from "@/lib/constants/theme";
import type { SystemBenchmarkResultsProps, SystemBenchmarkSectionProps } from "@/lib/interfaces/calibration";

function SystemBenchmarkResults({ report }: SystemBenchmarkResultsProps) {
  const { t } = useTranslation();
  const { server } = report;
  return (
    <View style={{ gap: SPACING.md }}>
      <AppText size="sm" weight="semibold" accessibilityRole="header">
        {t("calibration.systemBenchmark.resultsHeading")}
      </AppText>
      {server ? (
        <View style={{ gap: SPACING.xs }}>
          <AppText size="xs" tone="secondary">
            {`${t("calibration.systemBenchmark.facts.serverProcessor")}: ${
              server.cpuModel
                ? t("calibration.systemBenchmark.facts.coresWithModel", { count: server.logicalCores, model: server.cpuModel })
                : t("calibration.systemBenchmark.facts.coreCount", { count: server.logicalCores })
            }`}
          </AppText>
          <AppText size="xs" tone="secondary">
            {`${t("calibration.systemBenchmark.facts.serverMemory")}: ${t("calibration.systemBenchmark.facts.memoryWithFree", {
              total: server.memoryGb,
              free: server.freeMemoryGb,
            })}`}
          </AppText>
          <AppText size="xs" tone="secondary">
            {`${t("calibration.systemBenchmark.facts.cardsLoaded")}: ${server.loadedCardCount.toLocaleString()}`}
          </AppText>
        </View>
      ) : null}
      {report.stages.map((stage) => {
        const rating = rateSystemBenchmarkStage(stage.stage, stage.typicalMs);
        return (
          <View key={stage.stage} style={{ flexDirection: "row", alignItems: "flex-start", gap: SPACING.sm }}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText size="sm" weight="medium">
                {t(`calibration.systemBenchmark.stages.${stage.stage}.name`)}
              </AppText>
              <AppText size="xs" tone="secondary">
                {t(`calibration.systemBenchmark.stages.${stage.stage}.description`)}
              </AppText>
              <AppText size="xs">
                {t("calibration.systemBenchmark.timings", { typical: stage.typicalMs, first: stage.firstRunMs })}
              </AppText>
            </View>
            <Pill label={t(`calibration.systemBenchmark.ratings.${rating}`)} tone={SYSTEM_BENCHMARK_RATING_PILL_TONES[rating]} />
          </View>
        );
      })}
      {systemBenchmarkFindings(report).map((finding) => (
        <Callout
          key={finding.key}
          tone={finding.tone}
          title={t(`calibration.systemBenchmark.findings.${finding.key}.title`)}
          description={t(`calibration.systemBenchmark.findings.${finding.key}.description`)}
        />
      ))}
    </View>
  );
}

export function SystemBenchmarkSection({ benchmark }: SystemBenchmarkSectionProps) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { runBenchmark, isRunning, hasFailed, currentStep, report } = benchmark;

  useEffect(() => {
    if (report) AccessibilityInfo.announceForAccessibility(t("calibration.systemBenchmark.finished"));
  }, [report, t]);

  const copyResults = async () => {
    if (!report) return;
    await Clipboard.setStringAsync(formatSystemBenchmarkReport(report));
    showToast({ tone: "success", message: t("calibration.systemBenchmark.copied") });
  };

  return (
    <SettingsSection title={t("calibration.systemBenchmark.heading")} description={t("calibration.systemBenchmark.description")}>
      <Surface style={{ gap: SPACING.md }}>
        <Button
          icon="stats"
          label={
            isRunning
              ? t("calibration.systemBenchmark.running")
              : report
                ? t("calibration.systemBenchmark.runAgain")
                : t("calibration.systemBenchmark.run")
          }
          disabled={isRunning}
          onPress={runBenchmark}
        />
        <AppText size="xs" tone="secondary" accessibilityLiveRegion="polite">
          {isRunning && currentStep
            ? t(`calibration.systemBenchmark.steps.${currentStep}`)
            : t("calibration.systemBenchmark.privacyNote")}
        </AppText>
        {hasFailed && !isRunning ? <Callout tone="destructive" title={t("calibration.systemBenchmark.failed")} /> : null}
        {report && !isRunning ? (
          <>
            <SystemBenchmarkResults report={report} />
            <Button
              variant="secondary"
              icon="copy"
              label={t("calibration.systemBenchmark.copy")}
              onPress={() =>
                void copyResults().catch(() =>
                  showToast({ tone: "destructive", message: t("calibration.systemBenchmark.copyFailed") }),
                )
              }
            />
          </>
        ) : null}
      </Surface>
    </SettingsSection>
  );
}
