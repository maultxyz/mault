import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
import { useToast } from "@/components/ui/toast-provider";
import { revertReprice } from "@/features/business/api/business-access";
import { BULK_JOB_NOTICES_QUERY_KEY } from "@/lib/constants/bulk-jobs";
import { BUSINESS_QUERY_KEY } from "@/lib/constants/business";
import type { RepriceToUndo } from "@/lib/interfaces/bulk-jobs";

export function useUndoReprice() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ runId }: RepriceToUndo) => revertReprice(runId),
    onSuccess: ({ queuedJob }, { changedCount }) => {
      void queryClient.invalidateQueries({ queryKey: BULK_JOB_NOTICES_QUERY_KEY });
      if (queuedJob) return;
      void queryClient.invalidateQueries({ queryKey: BUSINESS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ["collection-cards"] });
      const message = t("bulkJobs.tray.undone", { count: changedCount });
      showToast({ message, tone: "success" });
      AccessibilityInfo.announceForAccessibility(message);
    },
    onError: (error) => {
      const message = error.message || t("bulkJobs.tray.undoFailed");
      showToast({ message, tone: "destructive" });
      AccessibilityInfo.announceForAccessibility(message);
    },
  });
}
