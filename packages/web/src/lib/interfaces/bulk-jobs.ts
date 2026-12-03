import type { BulkJob } from "@magic-vault/shared";

export interface BulkJobCalloutProps {
  job: BulkJob;
  className?: string;
}

export interface BulkJobCalloutsProps {
  subjectGuid: string | null | undefined;
  className?: string;
}
