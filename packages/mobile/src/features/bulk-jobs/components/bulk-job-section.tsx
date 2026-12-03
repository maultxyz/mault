import { bulkJobLabel, bulkJobPercent } from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { ProgressBar } from "@/components/ui/progress-bar";
import { useToast } from "@/components/ui/toast-provider";
import { retryBulkJob } from "@/features/bulk-jobs/api/bulk-jobs";
import { useBulkJobsForSubject } from "@/features/bulk-jobs/api/use-bulk-jobs";
import { SPACING } from "@/lib/constants/theme";
import type { BulkJobSectionProps, BulkJobSectionsProps } from "@/lib/interfaces/bulk-jobs";

export function BulkJobSection({ job }: BulkJobSectionProps) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [isRetrying, setIsRetrying] = useState(false);
  const label = bulkJobLabel(job);
  const names = { name: job.subjectName, target: job.targetName ?? "" };
  const counts = { processed: job.processedCount, total: job.totalCount };

  const retry = async () => {
    setIsRetrying(true);
    try {
      await retryBulkJob(job.guid);
    } catch (error) {
      const message = error instanceof Error ? error.message : t("bulkJobs.retryFailed");
      showToast({ message, tone: "destructive" });
      AccessibilityInfo.announceForAccessibility(message);
    } finally {
      setIsRetrying(false);
    }
  };

  if (job.hasFailed) {
    return (
      <Callout
        tone="destructive"
        title={t("bulkJobs.failedTitle", { task: t(`bulkJobs.task.${label}`, names) })}
        description={t("bulkJobs.failed", counts)}
        action={
          <Button
            variant="secondary"
            icon="refresh"
            label={t("bulkJobs.retry")}
            loading={isRetrying}
            onPress={() => void retry()}
          />
        }
      />
    );
  }

  return (
    <View style={{ gap: SPACING.sm }}>
      <Callout
        tone="info"
        title={t(`bulkJobs.running.${label}`, { ...names, percent: bulkJobPercent(job) })}
        description={t(`bulkJobs.steps.${label}`, names)}
      />
      <View style={{ flexDirection: "row" }}>
        <ProgressBar
          fraction={job.processedCount / Math.max(job.totalCount, 1)}
          accessibilityValue={{
            min: 0,
            max: job.totalCount,
            now: job.processedCount,
            text: t("bulkJobs.counts", counts),
          }}
        />
      </View>
      <AppText size="sm" tone="secondary" accessibilityLiveRegion="polite">
        {t("bulkJobs.counts", counts)}
      </AppText>
      <AppText size="sm" tone="secondary">
        {t("bulkJobs.leaveHint")}
      </AppText>
    </View>
  );
}

export function BulkJobSections({ subjectGuid }: BulkJobSectionsProps) {
  const jobs = useBulkJobsForSubject(subjectGuid);
  if (jobs.length === 0) return null;
  return (
    <View style={{ gap: SPACING.md }}>
      {jobs.map((job) => (
        <BulkJobSection key={job.guid} job={job} />
      ))}
    </View>
  );
}
