import type { BulkJob, BulkJobNotice } from "@magic-vault/shared";

export interface BulkJobSectionProps {
  job: BulkJob;
}

export interface BulkJobSectionsProps {
  subjectGuid: string | null | undefined;
}

export interface BulkJobsQueryInput {
  refetchesOnMount?: boolean;
}

export interface BackgroundTasks {
  jobs: BulkJob[];
  notices: BulkJobNotice[];
  dismissNotice: (jobGuid: string) => void;
  dismissFailedJob: (jobGuid: string) => void;
}

export interface BulkJobAlertProps {
  job: BulkJob;
  detail?: string;
  onDismiss?: () => void;
}

export interface BulkJobRetryButtonProps {
  job: BulkJob;
}

export interface BulkJobNoticeActionsProps {
  job: BulkJob;
  onUndone: () => void;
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
