import { bulkJobsKeys } from "@/features/bulk-jobs/api/bulk-jobs";
import { businessKeys, revertReprice } from "@/features/business/api/business";
import { collectionCardsKeys } from "@/features/collections/api/collection-cards";
import type { RepriceToUndo } from "@/lib/interfaces/bulk-jobs";
import { toast } from "@/lib/toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function useUndoReprice() {
  const { t } = useTranslation("common");
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ runId }: RepriceToUndo) => {
      const result = await revertReprice(runId);
      if (!result.success || !result.data) throw new Error(result.message);
      return result.data;
    },
    onSuccess: ({ queuedJob }, { changedCount }) => {
      void queryClient.invalidateQueries({ queryKey: bulkJobsKeys.notices() });
      if (queuedJob) return;
      void queryClient.invalidateQueries({ queryKey: businessKeys.root() });
      void queryClient.invalidateQueries({ queryKey: collectionCardsKeys.root() });
      toast.success(t("bulkJobs.tray.undone", { count: changedCount }));
    },
    onError: (error) => toast.error(error.message || t("bulkJobs.tray.undoFailed")),
  });
}
