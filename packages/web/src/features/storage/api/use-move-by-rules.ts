import { useOrg } from "@/features/companies/api/use-organization";
import { announceQueuedBulkJob } from "@/features/bulk-jobs/lib/queued-bulk-jobs";
import { invalidateCollectionCards } from "@/features/collections/lib/card-page-cache";
import { storageLocationKeys } from "@/features/storage/api/storage-locations";
import {
  confirmMoveToCollectionLeavingBusiness,
  confirmMoveToLocationLeavingBusiness,
} from "@/features/storage/lib/private-moves";
import { apiPost } from "@/lib/api/client";
import type { MoveByRulesSource } from "@/lib/interfaces/storage";
import { privateInventoryErrorMessage } from "@/lib/private-inventory-errors";
import { toast } from "@/lib/toast";
import {
  collectionGuidFromMoveTarget,
  MOVE_BY_RULES_PATH,
  moveTargetsOfRules,
  type BulkMoveRules,
  type MoveByRulesRequest,
  type MoveByRulesResult,
  type Result,
} from "@magic-vault/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function useMoveByRules({
  scanIds,
  sourceCollectionGuids,
  sourceLocationGuid,
}: MoveByRulesSource) {
  const { t } = useTranslation("storage");
  const queryClient = useQueryClient();
  const { activeOrg } = useOrg();

  const confirmTargets = async (rules: BulkMoveRules) => {
    for (const target of moveTargetsOfRules(rules)) {
      const targetCollectionGuid = collectionGuidFromMoveTarget(target);
      const confirmed = targetCollectionGuid
        ? await confirmMoveToCollectionLeavingBusiness(queryClient, {
            targetCollectionGuid,
            sourceCollectionGuids: sourceCollectionGuids.filter(
              (guid) => guid !== targetCollectionGuid,
            ),
          })
        : await confirmMoveToLocationLeavingBusiness(queryClient, {
            orgId: activeOrg?.id,
            locationGuid: target,
            sourceLocationGuid,
            sourceCollectionGuids,
          });
      if (!confirmed) return false;
    }
    return true;
  };

  return async (rules: BulkMoveRules): Promise<boolean> => {
    if (!(await confirmTargets(rules))) return false;
    const request: MoveByRulesRequest = { scanIds, ...rules };
    try {
      const result = announceQueuedBulkJob(
        await apiPost<Result<MoveByRulesResult>>(
          `/api/collections${MOVE_BY_RULES_PATH}`,
          request,
        ),
      );
      if (!result.success || !result.data) {
        toast.error(
          privateInventoryErrorMessage(result) ??
            result.message ??
            t("moveRules.failed"),
        );
        return false;
      }
      if (!result.data.queuedJob) {
        toast.success(t("moveRules.moved", { count: result.data.moved }));
      }
      return true;
    } catch (error) {
      console.error("Failed to move cards by rules:", error);
      toast.error(t("moveRules.failed"));
      return false;
    } finally {
      void queryClient.invalidateQueries({
        queryKey: storageLocationKeys.root(),
      });
      for (const guid of sourceCollectionGuids) {
        void invalidateCollectionCards(queryClient, guid);
      }
    }
  };
}
