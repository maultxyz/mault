import {
  EMPLOYEE_TITLES_MAX,
  employeeTitleNameTaken,
  toEmployeeTitleSettings,
  withEmployeeTitleSaved,
  withoutEmployeeTitle,
  type EmployeeTitleInput,
  type EmployeeTitleSettings,
  type EmployeeTitlesResponse,
} from "@magic-vault/shared";
import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { authProvider } from "../auth";
import type { Transaction } from "../db";
import { orgSettings } from "../db/schema";
import { logActivity } from "./activity-log";
import {
  EMPLOYEE_TITLE_NAME_TAKEN_MESSAGE,
  EMPLOYEE_TITLE_NOT_FOUND_MESSAGE,
  EMPLOYEE_TITLES_LIMIT_MESSAGE,
} from "./constants/business";
import type { AuditRecorder } from "./interfaces/audit";
import type { AssignableEmployee, BusinessResult } from "./interfaces/business";

export async function listAssignableEmployees(orgId: string): Promise<AssignableEmployee[]> {
  const members = await authProvider.listOrganisationUsers(orgId);
  return members
    .filter((member) => member.orgs.find((org) => org.id === orgId)?.role === "member")
    .map((member) => ({ userId: member.id, name: member.name || member.email }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function employeeTitlesResponse(
  settings: EmployeeTitleSettings,
  employees: readonly AssignableEmployee[],
  canEdit: boolean,
): EmployeeTitlesResponse {
  const titleGuids = new Set(settings.titles.map((title) => title.guid));
  return {
    titles: settings.titles,
    members: employees.map(({ userId, name }) => {
      const guid = settings.titleGuidByUserId[userId];
      return { userId, name, titleGuid: guid && titleGuids.has(guid) ? guid : null };
    }),
    canEdit,
  };
}

async function lockEmployeeTitles(tx: Transaction, orgId: string): Promise<EmployeeTitleSettings> {
  await tx.insert(orgSettings).values({ orgId }).onConflictDoNothing({ target: [orgSettings.orgId] });
  const [row] = await tx
    .select({ employeeTitles: orgSettings.employeeTitles })
    .from(orgSettings)
    .where(eq(orgSettings.orgId, orgId))
    .for("update");
  return toEmployeeTitleSettings(row?.employeeTitles);
}

async function storeEmployeeTitles(tx: Transaction, orgId: string, settings: EmployeeTitleSettings): Promise<void> {
  await tx
    .update(orgSettings)
    .set({ employeeTitles: settings, updatedAt: new Date() })
    .where(eq(orgSettings.orgId, orgId));
}

function auditedTitle(settings: EmployeeTitleSettings, guid: string) {
  const title = settings.titles.find((entry) => entry.guid === guid);
  return title
    ? {
        ...title,
        memberUserIds: Object.keys(settings.titleGuidByUserId).filter(
          (userId) => settings.titleGuidByUserId[userId] === guid,
        ),
      }
    : null;
}

export async function saveEmployeeTitle(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  existingGuid: string | null,
  input: EmployeeTitleInput,
  employees: readonly AssignableEmployee[],
): Promise<BusinessResult> {
  const stored = await lockEmployeeTitles(tx, orgId);
  if (existingGuid && !stored.titles.some((title) => title.guid === existingGuid)) {
    return { success: false, message: EMPLOYEE_TITLE_NOT_FOUND_MESSAGE };
  }
  if (!existingGuid && stored.titles.length >= EMPLOYEE_TITLES_MAX) {
    return { success: false, message: EMPLOYEE_TITLES_LIMIT_MESSAGE };
  }
  if (employeeTitleNameTaken(stored.titles, input.name, existingGuid)) {
    return { success: false, message: EMPLOYEE_TITLE_NAME_TAKEN_MESSAGE };
  }
  const guid = existingGuid ?? randomUUID();
  const next = withEmployeeTitleSaved(stored, guid, input, new Set(employees.map(({ userId }) => userId)));
  await storeEmployeeTitles(tx, orgId, next);
  await logActivity(audit, {
    action: existingGuid ? "employeeTitle.updated" : "employeeTitle.created",
    summary: input.name,
    details: { before: auditedTitle(stored, guid), after: auditedTitle(next, guid) },
  });
  return { success: true, data: employeeTitlesResponse(next, employees, true) };
}

export async function deleteEmployeeTitle(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  guid: string,
  employees: readonly AssignableEmployee[],
): Promise<BusinessResult> {
  const stored = await lockEmployeeTitles(tx, orgId);
  const title = stored.titles.find((entry) => entry.guid === guid);
  if (!title) return { success: false, message: EMPLOYEE_TITLE_NOT_FOUND_MESSAGE };
  const next = withoutEmployeeTitle(stored, guid);
  await storeEmployeeTitles(tx, orgId, next);
  await logActivity(audit, {
    action: "employeeTitle.deleted",
    summary: title.name,
    details: { before: auditedTitle(stored, guid), after: null },
  });
  return { success: true, data: employeeTitlesResponse(next, employees, true) };
}
