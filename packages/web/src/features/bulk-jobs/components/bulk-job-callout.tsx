import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { retryBulkJob } from "@/features/bulk-jobs/api/bulk-jobs";
import { useBulkJobsForSubject } from "@/features/bulk-jobs/api/use-bulk-jobs";
import type { BulkJobCalloutProps, BulkJobCalloutsProps } from "@/lib/interfaces/bulk-jobs";
import { toast } from "@/lib/toast";
import { bulkJobLabel, bulkJobPercent } from "@magic-vault/shared";
import { IconAlertTriangle, IconLoader2, IconRefresh } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function BulkJobCallout({ job, className }: BulkJobCalloutProps) {
  const { t } = useTranslation();
  const [isRetrying, setIsRetrying] = useState(false);
  const label = bulkJobLabel(job);
  const names = { name: job.subjectName, target: job.targetName ?? "" };
  const counts = { processed: job.processedCount, total: job.totalCount };

  const retry = async () => {
    setIsRetrying(true);
    const result = await retryBulkJob(job.guid).catch(() => null);
    setIsRetrying(false);
    if (!result?.success) toast.error(result?.message ?? t("bulkJobs.retryFailed"));
  };

  if (job.hasFailed) {
    return (
      <Callout
        variant="error"
        icon={IconAlertTriangle}
        className={className}
        title={t("bulkJobs.failedTitle", { task: t(`bulkJobs.task.${label}`, names) })}
        action={
          <Button variant="outline" disabled={isRetrying} onClick={() => void retry()}>
            {isRetrying ? <IconLoader2 className="animate-spin motion-reduce:animate-none" /> : <IconRefresh />}
            {t("bulkJobs.retry")}
          </Button>
        }
      >
        {t("bulkJobs.failed", counts)}
      </Callout>
    );
  }

  return (
    <Callout
      variant="info"
      icon={IconLoader2}
      className={className}
      title={t(`bulkJobs.running.${label}`, { ...names, percent: bulkJobPercent(job) })}
    >
      <div className="flex flex-col gap-1.5">
        <p>{t(`bulkJobs.steps.${label}`, names)}</p>
        <Progress
          aria-label={t("bulkJobs.progressLabel")}
          value={job.processedCount}
          max={Math.max(job.totalCount, 1)}
          size="sm"
        />
        <p className="tabular-nums" role="status">
          {t("bulkJobs.counts", counts)}
        </p>
        <p>{t("bulkJobs.leaveHint")}</p>
      </div>
    </Callout>
  );
}

export function BulkJobCallouts({ subjectGuid, className }: BulkJobCalloutsProps) {
  const jobs = useBulkJobsForSubject(subjectGuid);
  if (jobs.length === 0) return null;
  return (
    <div className={className}>
      <div className="flex flex-col gap-2">
        {jobs.map((job) => (
          <BulkJobCallout key={job.guid} job={job} />
        ))}
      </div>
    </div>
  );
}
