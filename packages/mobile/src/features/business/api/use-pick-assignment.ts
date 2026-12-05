import {
  canPickAssignedOrder,
  isPickAssignmentTracked,
  pickAssignmentState,
  type FulfilmentOrder,
  type FulfilmentOrderDetail,
} from "@magic-vault/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { assignOrder, orderQueryKey, pickAssigneesQueryOptions } from "@/features/business/api/business";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { useBusinessAction } from "@/features/business/api/use-business-action";
import { useSession } from "@/lib/auth/session";

export function useClaimPicksForBatch(orders: FulfilmentOrder[]): string | null {
  const { user } = useSession();
  const userId = user?.id ?? null;
  const { t } = useTranslation();
  const { run } = useBusinessAction();
  const claimedGuids = useRef(new Set<string>());
  const unassignedKey = orders
    .filter((order) => isPickAssignmentTracked(order) && order.assignedToUserId === null)
    .map((order) => order.guid)
    .filter((guid) => !claimedGuids.current.has(guid))
    .join(",");

  useEffect(() => {
    if (!userId || !unassignedKey) return;
    const guids = unassignedKey.split(",");
    for (const guid of guids) claimedGuids.current.add(guid);
    void run(
      () => Promise.all(guids.map((guid) => assignOrder(guid, { userId }))),
      t("business.picks.assignment.claimedForBatch", { count: guids.length }),
    );
  }, [unassignedKey, userId, run, t]);

  return userId;
}

export function usePickAssignment(order: FulfilmentOrder | null | undefined) {
  const { t } = useTranslation();
  const { user, activeOrgId } = useSession();
  const userId = user?.id ?? null;
  const access = useQuery(businessAccessQueryOptions(activeOrgId));
  const { run } = useBusinessAction();
  const queryClient = useQueryClient();
  const isManager = access.data?.canManageSettings ?? false;
  const isTracked = !!order && isPickAssignmentTracked(order);
  const state = order && isTracked ? pickAssignmentState(order, userId) : null;
  const assignees = useQuery(pickAssigneesQueryOptions(activeOrgId, isTracked && isManager));

  const assign = async (assignedToUserId: string | null) => {
    if (!order) return false;
    const name =
      assignedToUserId === userId
        ? (user?.name ?? null)
        : (assignees.data?.find((assignee) => assignee.userId === assignedToUserId)?.name ?? null);
    const key = orderQueryKey(order.guid);
    const previous = queryClient.getQueryData<FulfilmentOrderDetail>(key);
    queryClient.setQueryData<FulfilmentOrderDetail>(key, (current) =>
      current ? { ...current, assignedToUserId, assignedToName: assignedToUserId ? name : null } : current,
    );
    const succeeded = await run(
      () => assignOrder(order.guid, { userId: assignedToUserId }),
      !assignedToUserId
        ? t("business.picks.assignment.unassigned")
        : assignedToUserId === userId
          ? t("business.picks.assignment.assignedToYou")
          : t("business.picks.assignment.assignedTo", { name: name ?? "" }),
    );
    if (!succeeded) queryClient.setQueryData(key, previous);
    return succeeded;
  };

  return {
    userId,
    isManager,
    isTracked,
    state,
    canPick: !order || canPickAssignedOrder(order, userId),
    canManage: state !== "someoneElse" || isManager,
    assignees: assignees.data ?? [],
    assign,
  };
}
