import { Button } from "@/components/ui/button";
import { useBulkJobs } from "@/features/bulk-jobs/api/use-bulk-jobs";
import { BACKGROUND_TASKS_PATH } from "@/lib/constants/bulk-jobs";
import { bulkJobsPercent } from "@magic-vault/shared";
import { IconAlertTriangle, IconStack2 } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";

export function BackgroundTasksTopBarButton() {
  const { t } = useTranslation("common");
  const { pathname } = useLocation();
  const jobs = useBulkJobs();
  const percent = bulkJobsPercent(jobs);
  const stoppedCount = jobs.filter((job) => job.hasFailed).length;
  const runningCount = jobs.length - stoppedCount;
  const label = [
    t("bulkJobs.page.title"),
    runningCount > 0 &&
      t("bulkJobs.page.statusCount", { status: t("bulkJobs.page.status.running"), total: runningCount }),
    percent !== null && `${percent}%`,
    stoppedCount > 0 &&
      t("bulkJobs.page.statusCount", { status: t("bulkJobs.page.status.stopped"), total: stoppedCount }),
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Button
      variant="ghost"
      size="icon-lg"
      aria-label={label}
      aria-current={pathname === BACKGROUND_TASKS_PATH ? "page" : undefined}
      nativeButton={false}
      role="link"
      render={<Link to={BACKGROUND_TASKS_PATH} />}
    >
      <span className="flex flex-col items-center gap-0.5">
        {stoppedCount > 0 ? <IconAlertTriangle className="text-destructive" /> : <IconStack2 />}
        {percent !== null && (
          <span aria-hidden className="h-0.5 w-4 overflow-hidden rounded-full bg-foreground/15">
            <span className="block h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
          </span>
        )}
      </span>
    </Button>
  );
}
