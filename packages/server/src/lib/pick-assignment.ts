import type { BusinessAccess, FulfilmentOrder, PickAssignee } from "@magic-vault/shared";
import { and, eq, inArray, isNull } from "drizzle-orm";
import type { Context } from "hono";
import { authProvider } from "../auth";
import { db, type Transaction } from "../db";
import { fulfilmentOrders } from "../db/schema";
import { logActivity } from "./activity-log";
import { loadBusinessSettings, memberPermissionsOf } from "./business-access";
import {
  BUSINESS_MANAGER_ROLES,
  PICK_ASSIGNED_TO_SOMEONE_ELSE_MESSAGE,
  PICK_ASSIGNEE_NOT_ALLOWED_MESSAGE,
  PICK_ASSIGNMENT_FORBIDDEN_MESSAGE,
} from "./constants/business";
import { isFeatureEnabled } from "./feature-flags";
import type { AuditRecorder } from "./interfaces/audit";
import type { AssignablePickRow, PickAssignmentPurpose } from "./interfaces/pick-assignment";
import { getUserDisplayName, isPlatformStaff, type AppEnv } from "../middleware/auth";

export async function isPickAssignmentEnabled(c: Context<AppEnv>): Promise<boolean> {
  return isFeatureEnabled("pickAssignment", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}

export function pickAssignmentFailure(
  row: AssignablePickRow,
  userId: string,
  purpose: PickAssignmentPurpose,
  access: BusinessAccess,
): string | null {
  if (!row.assignedToUserId || row.assignedToUserId === userId) return null;
  if (purpose === "manage" && access.canAssignPicks) return null;
  return PICK_ASSIGNED_TO_SOMEONE_ELSE_MESSAGE;
}

export function pickAssigneeChangeFailure(
  row: AssignablePickRow,
  userId: string,
  assignedToUserId: string | null,
  access: BusinessAccess,
  assignees: PickAssignee[],
): string | null {
  if (!access.canAssignPicks) {
    if (assignedToUserId !== null && assignedToUserId !== userId) return PICK_ASSIGNMENT_FORBIDDEN_MESSAGE;
    const failure = pickAssignmentFailure(row, userId, "pick", access);
    if (failure) return failure;
  }
  if (assignedToUserId && !assignees.some((assignee) => assignee.userId === assignedToUserId)) {
    return PICK_ASSIGNEE_NOT_ALLOWED_MESSAGE;
  }
  return null;
}

export async function claimPicksForPicking(
  tx: Transaction,
  audit: AuditRecorder,
  rows: AssignablePickRow[],
  userId: string,
): Promise<string | null> {
  if (rows.some((row) => row.assignedToUserId && row.assignedToUserId !== userId)) {
    return PICK_ASSIGNED_TO_SOMEONE_ELSE_MESSAGE;
  }
  const unassigned = rows.filter((row) => !row.assignedToUserId);
  if (unassigned.length === 0) return null;
  const claimed = await tx
    .update(fulfilmentOrders)
    .set({ assignedToUserId: userId, assignedAt: new Date() })
    .where(
      and(
        inArray(
          fulfilmentOrders.id,
          unassigned.map((row) => row.id),
        ),
        isNull(fulfilmentOrders.assignedToUserId),
      ),
    )
    .returning({ id: fulfilmentOrders.id });
  if (claimed.length < unassigned.length) return PICK_ASSIGNED_TO_SOMEONE_ELSE_MESSAGE;
  for (const row of unassigned) {
    await logActivity(audit, {
      action: "order.assigned",
      summary: row.name,
      details: { orderGuid: row.guid, assignedToUserId: userId, previousUserId: null },
    });
  }
  return null;
}

export async function withPickAssignee<Order extends FulfilmentOrder>(
  order: Order,
  assignedToUserId: string | null,
): Promise<Order> {
  return {
    ...order,
    assignedToUserId,
    assignedToName: assignedToUserId ? await getUserDisplayName(assignedToUserId) : null,
  };
}

export async function loadPickAssignees(orgId: string): Promise<PickAssignee[]> {
  const settings = await loadBusinessSettings(db, orgId);
  const managerRoles: readonly string[] = BUSINESS_MANAGER_ROLES;
  const members = await authProvider.listOrganisationUsers(orgId);
  const canFulfilOrders = await Promise.all(
    members.map(async (member) => {
      const role = member.orgs.find((org) => org.id === orgId)?.role ?? "";
      return managerRoles.includes(role) || (await memberPermissionsOf(settings, orgId, member.id)).fulfilOrders;
    }),
  );
  return members
    .filter((_, index) => canFulfilOrders[index])
    .map((member) => ({ userId: member.id, name: member.name ?? member.email.split("@")[0] }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function setPickAssignee(
  tx: Transaction,
  audit: AuditRecorder,
  row: AssignablePickRow,
  assignedToUserId: string | null,
): Promise<void> {
  await tx
    .update(fulfilmentOrders)
    .set({ assignedToUserId, assignedAt: assignedToUserId ? new Date() : null })
    .where(eq(fulfilmentOrders.id, row.id));
  await logActivity(audit, {
    action: "order.assigned",
    summary: row.name,
    details: {
      orderGuid: row.guid,
      assignedToUserId,
      previousUserId: row.assignedToUserId,
    },
  });
}
