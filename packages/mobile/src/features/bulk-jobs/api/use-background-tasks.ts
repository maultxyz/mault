import type { BulkJob, BulkJobNotice } from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useToast } from "@/components/ui/toast-provider";
import {
  dismissBulkJobNotice,
  dismissFailedBulkJob,
  fetchBulkJobNotices,
} from "@/features/bulk-jobs/api/bulk-jobs";
import { useBulkJobs } from "@/features/bulk-jobs/api/use-bulk-jobs";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useSession } from "@/lib/auth/session";
import {
  BULK_JOB_NOTICES_QUERY_KEY,
  BULK_JOBS_QUERY_KEY,
  NO_BULK_JOB_NOTICES,
  NO_BULK_JOBS,
} from "@/lib/constants/bulk-jobs";
import type { BackgroundTasks } from "@/lib/interfaces/bulk-jobs";

function useDismissal<TItem>(
  queryKey: QueryKey,
  dismiss: (guid: string) => Promise<void>,
  guidOf: (item: TItem) => string,
): (guid: string) => void {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const { mutate } = useMutation({
    mutationFn: dismiss,
    onMutate: async (guid) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<TItem[]>(queryKey);
      queryClient.setQueryData<TItem[]>(queryKey, (items) => items?.filter((item) => guidOf(item) !== guid));
      return { previous };
    },
    onError: (error, _guid, context) => {
      queryClient.setQueryData(queryKey, context?.previous);
      showToast({ message: error.message || t("bulkJobs.tray.dismissFailed"), tone: "destructive" });
    },
  });
  return mutate;
}

export function useBackgroundTasks(): BackgroundTasks {
  const { activeOrgId } = useSession();
  const billing = useQuery(billingQueryOptions(activeOrgId));
  const isEnabled = billing.data?.featureFlags?.queuedOperations === true;
  const jobs = useBulkJobs();
  const { data: notices = NO_BULK_JOB_NOTICES } = useQuery({
    queryKey: BULK_JOB_NOTICES_QUERY_KEY,
    queryFn: fetchBulkJobNotices,
    enabled: isEnabled,
    staleTime: Infinity,
  });
  const dismissNotice = useDismissal<BulkJobNotice>(
    BULK_JOB_NOTICES_QUERY_KEY,
    dismissBulkJobNotice,
    (notice) => notice.job.guid,
  );
  const dismissFailedJob = useDismissal<BulkJob>(BULK_JOBS_QUERY_KEY, dismissFailedBulkJob, (job) => job.guid);
  return {
    jobs: isEnabled ? jobs : NO_BULK_JOBS,
    notices: isEnabled ? notices : NO_BULK_JOB_NOTICES,
    dismissNotice,
    dismissFailedJob,
  };
}
