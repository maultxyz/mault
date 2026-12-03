import { bulkJobsForSubject, type BulkJob } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { fetchBulkJobs } from "@/features/bulk-jobs/api/bulk-jobs";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useSession } from "@/lib/auth/session";
import { BULK_JOBS_QUERY_KEY, NO_BULK_JOBS } from "@/lib/constants/bulk-jobs";

export function useBulkJobs(): BulkJob[] {
  const { activeOrgId } = useSession();
  const billing = useQuery(billingQueryOptions(activeOrgId));
  const isEnabled = billing.data?.featureFlags?.backgroundBulkActions === true;
  const { data } = useQuery({
    queryKey: BULK_JOBS_QUERY_KEY,
    queryFn: fetchBulkJobs,
    enabled: isEnabled,
    staleTime: Infinity,
  });
  return data ?? NO_BULK_JOBS;
}

export function useBulkJobsForSubject(subjectGuid: string | null | undefined): BulkJob[] {
  const jobs = useBulkJobs();
  return useMemo(() => bulkJobsForSubject(jobs, subjectGuid), [jobs, subjectGuid]);
}
