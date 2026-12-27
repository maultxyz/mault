import { employeeTitleFormSchema } from "@magic-vault/shared";
import { Hono, type Context } from "hono";
import type { Transaction } from "../../db";
import { isEmployeeTitlesEnabled, loadBusinessSettings } from "../../lib/business-access";
import {
  BUSINESS_FORBIDDEN_RESULT,
  BUSINESS_UPGRADE_REQUIRED_RESULT,
  EMPLOYEE_TITLE_INVALID_MESSAGE,
  EMPLOYEE_TITLE_OWNER_ONLY_MESSAGE,
} from "../../lib/constants/business";
import { UUID_PATTERN } from "../../lib/constants/validation";
import {
  deleteEmployeeTitle,
  employeeTitlesResponse,
  listAssignableEmployees,
  saveEmployeeTitle,
} from "../../lib/employee-titles";
import type { AuditRecorder } from "../../lib/interfaces/audit";
import type { AssignableEmployee, BusinessResult } from "../../lib/interfaces/business";
import {
  rejectAccountChangesWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { businessQuery, notFound } from "./shared";

async function changeEmployeeTitles(
  c: Context<AppEnv>,
  change: (
    tx: Transaction,
    audit: AuditRecorder,
    employees: AssignableEmployee[],
  ) => Promise<BusinessResult>,
) {
  if (!(await isEmployeeTitlesEnabled(c.get("orgId"), c.get("userId")))) return c.json(BUSINESS_FORBIDDEN_RESULT);
  if (c.get("orgRole") !== "owner") return c.json(notFound(EMPLOYEE_TITLE_OWNER_ONLY_MESSAGE));
  const employees = await listAssignableEmployees(c.get("orgId"));
  return businessQuery(c, async (tx, access, audit) =>
    access.isLocked ? BUSINESS_UPGRADE_REQUIRED_RESULT : change(tx, audit, employees),
  );
}

async function saveFromRequest(c: Context<AppEnv>, guid: string | null) {
  const parsed = employeeTitleFormSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success || (guid !== null && !UUID_PATTERN.test(guid))) {
    return c.json({ success: false, message: EMPLOYEE_TITLE_INVALID_MESSAGE }, 400);
  }
  return changeEmployeeTitles(c, (tx, audit, employees) =>
    saveEmployeeTitle(tx, audit, c.get("orgId"), guid, parsed.data, employees),
  );
}

export const employeeTitlesRoute = new Hono<AppEnv>()
  .get("/employee-titles", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    if (!(await isEmployeeTitlesEnabled(orgId, c.get("userId")))) return c.json(BUSINESS_FORBIDDEN_RESULT);
    const employees = await listAssignableEmployees(orgId);
    return businessQuery(c, async (tx, access) => {
      if (access.isLocked) return BUSINESS_UPGRADE_REQUIRED_RESULT;
      if (!access.canManageSettings) return BUSINESS_FORBIDDEN_RESULT;
      const { employeeTitles } = await loadBusinessSettings(tx, orgId);
      return {
        success: true,
        data: employeeTitlesResponse(employeeTitles, employees, c.get("orgRole") === "owner"),
      };
    });
  })
  .post("/employee-titles", requireAuth, requireOrg, rejectAccountChangesWhileImpersonating, (c) =>
    saveFromRequest(c, null),
  )
  .put("/employee-titles/:guid", requireAuth, requireOrg, rejectAccountChangesWhileImpersonating, (c) =>
    saveFromRequest(c, c.req.param("guid")),
  )
  .delete("/employee-titles/:guid", requireAuth, requireOrg, rejectAccountChangesWhileImpersonating, async (c) => {
    const guid = c.req.param("guid");
    if (!UUID_PATTERN.test(guid)) return c.json({ success: false, message: EMPLOYEE_TITLE_INVALID_MESSAGE }, 400);
    return changeEmployeeTitles(c, (tx, audit, employees) =>
      deleteEmployeeTitle(tx, audit, c.get("orgId"), guid, employees),
    );
  });
