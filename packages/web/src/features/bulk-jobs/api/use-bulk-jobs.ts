import { getBulkJobs, bulkJobsKeys } from "@/features/bulk-jobs/api/bulk-jobs";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { NO_BULK_JOBS } from "@/lib/constants/bulk-jobs";
import { bulkJobsForSubject, type BulkJob } from "@magic-vault/shared";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

export const bulkJobsQueryOptions = (isEnabled: boolean) =>
  queryOptions({
    queryKey: bulkJobsKeys.root(),
    queryFn: getBulkJobs,
    enabled: isEnabled,
    staleTime: Infinity,
  });

export function useBulkJobs(): BulkJob[] {
  const { data } = useQuery(bulkJobsQueryOptions(useFeatureFlag("backgroundBulkActions")));
  return data ?? NO_BULK_JOBS;
}

export function useBulkJobsForSubject(subjectGuid: string | null | undefined): BulkJob[] {
  const jobs = useBulkJobs();
  return useMemo(() => bulkJobsForSubject(jobs, subjectGuid), [jobs, subjectGuid]);
}
