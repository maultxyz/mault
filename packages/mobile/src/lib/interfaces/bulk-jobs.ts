import type { BulkJob } from "@magic-vault/shared";

export interface BulkJobSectionProps {
  job: BulkJob;
}

export interface BulkJobSectionsProps {
  subjectGuid: string | null | undefined;
}
