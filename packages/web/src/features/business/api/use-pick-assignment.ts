import {
  assignOrder,
  assignOrders,
  businessKeys,
  pickAssigneesQueryOptions,
} from "@/features/business/api/business";
import { useBusinessAccess, useBusinessAction } from "@/features/business/api/use-business";
import { useAuthSession } from "@/lib/auth";
import {
  canPickAssignedOrder,
  isPickAssignmentTracked,
  pickAssignmentState,
  type FulfilmentOrder,
  type FulfilmentOrderDetail,
  type PagedList,
} from "@magic-vault/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "@/lib/toast";
import { useTranslation } from "react-i18next";

export function useClaimPicksForBatch(orders: FulfilmentOrder[]) {
  const { data: session } = useAuthSession();
  const userId = session?.user?.id ?? null;
  const run = useBusinessAction();
  const claimedGuids = useRef(new Set<string>());
  const unassignedGuids = orders
    .filter((order) => isPickAssignmentTracked(order) && order.assignedToUserId === null)
    .map((order) => order.guid)
    .filter((guid) => !claimedGuids.current.has(guid));
  const unassignedKey = unassignedGuids.join(",");

  useEffect(() => {
    if (!userId || !unassignedKey) return;
    for (const guid of unassignedKey.split(",")) {
      claimedGuids.current.add(guid);
      void run(() => assignOrder(guid, { userId }), undefined, { refreshes: ["orders"] });
    }
  }, [unassignedKey, userId, run]);

  return userId;
}

export function usePickAssignment(order: FulfilmentOrder | null | undefined) {
  const { t } = useTranslation("business");
  const { data: session } = useAuthSession();
  const userId = session?.user?.id ?? null;
  const { orgId, access } = useBusinessAccess();
  const queryClient = useQueryClient();
  const run = useBusinessAction();
  const isManager = access?.canManageSettings ?? false;
  const isTracked = !!order && isPickAssignmentTracked(order);
  const state = order && isTracked ? pickAssignmentState(order, userId) : null;
  const assignees = useQuery(pickAssigneesQueryOptions(orgId, isTracked && isManager));

  const nameOf = (assignedToUserId: string) =>
    assignedToUserId === userId
      ? (session?.user?.name ?? null)
      : (assignees.data?.find((assignee) => assignee.userId === assignedToUserId)?.name ?? null);

  const assign = async (assignedToUserId: string | null) => {
    if (!order) return;
    const key = businessKeys.order(order.guid);
    const previous = queryClient.getQueryData<FulfilmentOrderDetail | null>(key);
    queryClient.setQueryData<FulfilmentOrderDetail | null>(key, (current) =>
      current
        ? {
            ...current,
            assignedToUserId,
            assignedToName: assignedToUserId ? nameOf(assignedToUserId) : null,
          }
        : current,
    );
    const name = assignedToUserId ? nameOf(assignedToUserId) : null;
    const result = await run(
      () => assignOrder(order.guid, { userId: assignedToUserId }),
      !assignedToUserId
        ? t("orders.assignment.unassigned")
        : assignedToUserId === userId
          ? t("orders.assignment.assignedToYou")
          : t("orders.assignment.assignedTo", { name: name ?? "" }),
      { refreshes: ["orders"] },
    );
    if (!result) queryClient.setQueryData(key, previous);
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

export function useBulkPickAssignment() {
  const { t } = useTranslation("business");
  const { data: session } = useAuthSession();
  const userId = session?.user?.id ?? null;
  const { orgId, access } = useBusinessAccess();
  const isManager = access?.canManageSettings ?? false;
  const queryClient = useQueryClient();
  const run = useBusinessAction();
  const assignees = useQuery(pickAssigneesQueryOptions(orgId, isManager));
  const [isAssigning, setIsAssigning] = useState(false);

  const canChange = (order: FulfilmentOrder) =>
    order.status === "open" &&
    (isManager || !order.assignedToUserId || order.assignedToUserId === userId);

  const assignAll = async (orders: FulfilmentOrder[], assignedToUserId: string | null) => {
    const changing = new Set(orders.filter(canChange).map((order) => order.guid));
    const assignedToName = !assignedToUserId
      ? null
      : assignedToUserId === userId
        ? (session?.user?.name ?? null)
        : (assignees.data?.find((assignee) => assignee.userId === assignedToUserId)?.name ?? null);
    const listKey = [...businessKeys.ordersRoot(), "list"];
    const previous = queryClient.getQueriesData<PagedList<FulfilmentOrder>>({ queryKey: listKey });
    queryClient.setQueriesData<PagedList<FulfilmentOrder>>({ queryKey: listKey }, (current) =>
      current
        ? {
            ...current,
            items: current.items.map((order) =>
              changing.has(order.guid) ? { ...order, assignedToUserId, assignedToName } : order,
            ),
          }
        : current,
    );
    setIsAssigning(true);
    const result = await run(
      () => assignOrders({ orderGuids: orders.map((order) => order.guid), userId: assignedToUserId }),
      undefined,
      { refreshes: ["orders"] },
    );
    setIsAssigning(false);
    if (!result?.data) {
      for (const [key, data] of previous) queryClient.setQueryData(key, data);
      return false;
    }
    const { updated, skipped } = result.data;
    if (updated > 0) {
      toast.success(
        assignedToUserId
          ? t("orders.bulk.done.assigned", { count: updated })
          : t("orders.bulk.done.unassigned", { count: updated }),
      );
    }
    if (skipped > 0) toast.warning(t("orders.bulk.assignSkipped", { count: skipped }));
    return true;
  };

  return {
    userId,
    isManager,
    isAssigning,
    assignees: assignees.data ?? [],
    canChange,
    assignAll,
  };
}
