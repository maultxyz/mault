import type { FulfilmentOrder, PickAssignmentState } from "./interfaces/business.interface";

export function pickAssignmentState(
  order: Pick<FulfilmentOrder, "assignedToUserId">,
  userId: string | null,
): PickAssignmentState {
  if (!order.assignedToUserId) return "unassigned";
  return order.assignedToUserId === userId ? "mine" : "someoneElse";
}

export function isPickAssignmentTracked(order: Pick<FulfilmentOrder, "assignedToUserId">): boolean {
  return order.assignedToUserId !== undefined;
}

export function canPickAssignedOrder(
  order: Pick<FulfilmentOrder, "assignedToUserId">,
  userId: string | null,
): boolean {
  return !isPickAssignmentTracked(order) || pickAssignmentState(order, userId) === "mine";
}

export function isOrderClaimableForBatch(
  order: Pick<FulfilmentOrder, "assignedToUserId">,
  userId: string | null,
): boolean {
  return !isPickAssignmentTracked(order) || pickAssignmentState(order, userId) !== "someoneElse";
}
