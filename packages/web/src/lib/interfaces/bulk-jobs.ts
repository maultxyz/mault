import type { BulkJob, BulkJobNotice } from "@magic-vault/shared";

export interface BulkJobCalloutProps {
  job: BulkJob;
  className?: string;
}

export interface BulkJobCalloutsProps {
  subjectGuid: string | null | undefined;
  className?: string;
}

export interface BackgroundTasks {
  jobs: BulkJob[];
  notices: BulkJobNotice[];
  dismissNotice: (jobGuid: string) => void;
  dismissFailedJob: (jobGuid: string) => void;
}

export interface BackgroundTasksTableProps {
  tasks: BackgroundTasks;
  userId: string | null;
}

export interface BackgroundTaskMenuProps {
  job: BulkJob;
  task: string;
  onDismiss: () => void;
}

export interface BulkJobActionsProps {
  job: BulkJob;
  onDismiss: () => void;
  onOpen?: () => void;
}

export interface BackgroundTasksTraySectionProps {
  tasks: BackgroundTasks;
  onNavigate: () => void;
}

export interface BulkJobTrayRowProps {
  job: BulkJob;
  detail?: string;
  onDismiss: () => void;
}

export interface BulkJobNoticeTrayRowProps {
  notice: BulkJobNotice;
  onDismiss: () => void;
  onOpen?: () => void;
}

export interface RepriceToUndo {
  runId: string;
  changedCount: number;
}
