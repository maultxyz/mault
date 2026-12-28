import {
  bulkJobsKeys,
  dismissBulkJobNotice,
  dismissFailedBulkJob,
  getBulkJobNotices,
} from "@/features/bulk-jobs/api/bulk-jobs";
import { useBulkJobs } from "@/features/bulk-jobs/api/use-bulk-jobs";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { NO_BULK_JOB_NOTICES, NO_BULK_JOBS } from "@/lib/constants/bulk-jobs";
import type { BackgroundTasks } from "@/lib/interfaces/bulk-jobs";
import { toast } from "@/lib/toast";
import type { BulkJob, BulkJobNotice, Result } from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

function useDismissal<TItem>(
  queryKey: QueryKey,
  dismiss: (guid: string) => Promise<Result<null>>,
  guidOf: (item: TItem) => string,
): (guid: string) => void {
  const { t } = useTranslation("common");
  const queryClient = useQueryClient();
  const { mutate } = useMutation({
    mutationFn: async (guid: string) => {
      const result = await dismiss(guid);
      if (!result.success) throw new Error(result.message);
    },
    onMutate: async (guid) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<TItem[]>(queryKey);
      queryClient.setQueryData<TItem[]>(queryKey, (items) => items?.filter((item) => guidOf(item) !== guid));
      return { previous };
    },
    onError: (error, _guid, context) => {
      queryClient.setQueryData(queryKey, context?.previous);
      toast.error(error.message || t("bulkJobs.tray.dismissFailed"));
    },
  });
  return mutate;
}

export function useBackgroundTasks(): BackgroundTasks {
  const isEnabled = useFeatureFlag("queuedOperations");
  const jobs = useBulkJobs();
  const { data: notices = NO_BULK_JOB_NOTICES } = useQuery({
    queryKey: bulkJobsKeys.notices(),
    queryFn: getBulkJobNotices,
    enabled: isEnabled,
    staleTime: Infinity,
  });
  const dismissNotice = useDismissal<BulkJobNotice>(
    bulkJobsKeys.notices(),
    dismissBulkJobNotice,
    (notice) => notice.job.guid,
  );
  const dismissFailedJob = useDismissal<BulkJob>(bulkJobsKeys.root(), dismissFailedBulkJob, (job) => job.guid);
  return {
    jobs: isEnabled ? jobs : NO_BULK_JOBS,
    notices: isEnabled ? notices : NO_BULK_JOB_NOTICES,
    dismissNotice,
    dismissFailedJob,
  };
}
