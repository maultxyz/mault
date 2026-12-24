import type { BulkJob, BulkJobNotice } from "@magic-vault/shared";

export interface BulkJobSectionProps {
  job: BulkJob;
}

export interface BulkJobSectionsProps {
  subjectGuid: string | null | undefined;
}

export interface BackgroundTasks {
  jobs: BulkJob[];
  notices: BulkJobNotice[];
  dismissNotice: (jobGuid: string) => void;
  dismissFailedJob: (jobGuid: string) => void;
}

export interface BackgroundTasksAlertsProps {
  tasks: BackgroundTasks;
  onOpenJob: (job: BulkJob) => void;
}

export interface BulkJobAlertProps {
  job: BulkJob;
  onDismiss: () => void;
}

export interface BulkJobNoticeAlertProps {
  notice: BulkJobNotice;
  onDismiss: () => void;
  onOpen: () => void;
}

export interface RepriceToUndo {
  runId: string;
  changedCount: number;
}
