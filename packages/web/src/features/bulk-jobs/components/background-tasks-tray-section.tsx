import {
  BulkJobNoticeTrayRow,
  BulkJobTrayRow,
} from "@/features/bulk-jobs/components/background-task-rows";
import type { BackgroundTasksTraySectionProps } from "@/lib/interfaces/bulk-jobs";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function BackgroundTasksTraySection({ tasks, onNavigate }: BackgroundTasksTraySectionProps) {
  const { t } = useTranslation("common");
  const headingId = useId();
  const { jobs, notices, dismissNotice, dismissFailedJob } = tasks;
  if (jobs.length === 0 && notices.length === 0) return null;
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-0.5">
      <h3
        id={headingId}
        className="px-1 pt-1 text-xs font-medium tracking-wide text-foreground/70 uppercase"
      >
        {t("bulkJobs.tray.heading")}
      </h3>
      <ul className="flex flex-col gap-0.5">
        {jobs.map((job) => (
          <BulkJobTrayRow key={job.guid} job={job} onDismiss={() => dismissFailedJob(job.guid)} />
        ))}
        {notices.map((notice) => (
          <BulkJobNoticeTrayRow
            key={notice.job.guid}
            notice={notice}
            onDismiss={() => dismissNotice(notice.job.guid)}
            onOpen={() => {
              dismissNotice(notice.job.guid);
              onNavigate();
            }}
          />
        ))}
      </ul>
    </section>
  );
}
