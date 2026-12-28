import { bulkJobsForSubject, type BulkJob } from "@magic-vault/shared";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { fetchBulkJobs } from "@/features/bulk-jobs/api/bulk-jobs";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useSession } from "@/lib/auth/session";
import { BULK_JOBS_QUERY_KEY, NO_BULK_JOBS } from "@/lib/constants/bulk-jobs";
import type { BulkJobsQueryInput } from "@/lib/interfaces/bulk-jobs";

const bulkJobsQueryOptions = (isEnabled: boolean) =>
  queryOptions({
    queryKey: BULK_JOBS_QUERY_KEY,
    queryFn: fetchBulkJobs,
    enabled: isEnabled,
    staleTime: Infinity,
  });

export function useBulkJobsQuery({ refetchesOnMount = false }: BulkJobsQueryInput = {}) {
  const { activeOrgId } = useSession();
  const billing = useQuery(billingQueryOptions(activeOrgId));
  return useQuery({
    ...bulkJobsQueryOptions(billing.data?.featureFlags?.backgroundBulkActions === true),
    refetchOnMount: refetchesOnMount ? "always" : true,
  });
}

export function useBulkJobs(): BulkJob[] {
  return useBulkJobsQuery().data ?? NO_BULK_JOBS;
}

export function useBulkJobsForSubject(subjectGuid: string | null | undefined): BulkJob[] {
  const jobs = useBulkJobs();
  return useMemo(() => bulkJobsForSubject(jobs, subjectGuid), [jobs, subjectGuid]);
}
