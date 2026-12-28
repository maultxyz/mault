import {
  PLATFORM_ADMIN_ROLE,
  sandboxOrganizationRequestSchema,
  type SandboxOrganizationResult,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { SANDBOX_DELETE_FROM_INSIDE_MESSAGE } from "../../lib/constants/sandbox-organizations";
import { createSandboxOrganization } from "../../lib/sandbox-organizations/create";
import { startSandboxDeletion } from "../../lib/sandbox-organizations/delete";
import { staffPasswordRefusal } from "../../lib/staff-password";
import {
  rejectAccountChangesWhileImpersonating,
  requireAuth,
  requireOrg,
  requireRole,
  type AppEnv,
} from "../../middleware/auth";

export const sandboxOrganizationsRoute = new Hono<AppEnv>()
  .post(
    "/organizations/:orgId/sandbox",
    requireAuth,
    requireOrg,
    rejectAccountChangesWhileImpersonating,
    requireRole(PLATFORM_ADMIN_ROLE),
    async (c) => {
      const request = sandboxOrganizationRequestSchema.safeParse(await c.req.json().catch(() => ({})));
      if (!request.success) return c.json({ success: false, message: "Invalid request." }, 400);
      const refused = await staffPasswordRefusal(c, request.data.password);
      if (refused) return c.json(refused);
      const result = await createSandboxOrganization(c.req.param("orgId"), {
        orgId: c.get("orgId"),
        userId: c.get("userId"),
      });
      if (result.status === "notFound") {
        return c.json({ success: false, message: "Organization not found." }, 404);
      }
      if (result.status === "isSandbox") {
        return c.json({ success: false, message: "A sandbox can't be duplicated." }, 400);
      }
      const created: SandboxOrganizationResult = { success: true, data: result.organization };
      return c.json(created);
    },
  )
  .delete(
    "/organizations/:orgId/sandbox",
    requireAuth,
    requireOrg,
    rejectAccountChangesWhileImpersonating,
    requireRole(PLATFORM_ADMIN_ROLE),
    async (c) => {
      const sandboxOrgId = c.req.param("orgId");
      if (sandboxOrgId === c.get("orgId")) {
        return c.json({ success: false, message: SANDBOX_DELETE_FROM_INSIDE_MESSAGE }, 409);
      }
      const isDeleting = await startSandboxDeletion(sandboxOrgId, {
        orgId: c.get("orgId"),
        userId: c.get("userId"),
      });
      if (!isDeleting) {
        return c.json({ success: false, message: "Only sandbox organizations can be deleted here." }, 404);
      }
      return c.json({ success: true, data: null });
    },
  );
