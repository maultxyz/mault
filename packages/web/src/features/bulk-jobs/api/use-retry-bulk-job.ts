import { retryBulkJob } from "@/features/bulk-jobs/api/bulk-jobs";
import { toast } from "@/lib/toast";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function useRetryBulkJob(jobGuid: string) {
  const { t } = useTranslation("common");
  const [isRetrying, setIsRetrying] = useState(false);
  const retry = async () => {
    setIsRetrying(true);
    const result = await retryBulkJob(jobGuid).catch(() => null);
    setIsRetrying(false);
    if (!result?.success) toast.error(result?.message ?? t("bulkJobs.retryFailed"));
  };
  return { isRetrying, retry };
}
