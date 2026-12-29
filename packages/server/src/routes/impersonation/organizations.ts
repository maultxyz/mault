import { ADMIN_ORGANIZATIONS_LIMIT, PLATFORM_STAFF_ROLES, QUERY_MIN_LENGTH } from "@magic-vault/shared";
import { Hono } from "hono";
import { authProvider } from "../../auth";
import { listSandboxOrganizationIds, withSandboxInfo } from "../../lib/sandbox-organizations/lookup";
import { requireAuth, requireRole, type AppEnv } from "../../middleware/auth";

export const organizationsRoute = new Hono<AppEnv>()
  .get("/organizations", requireAuth, requireRole(...PLATFORM_STAFF_ROLES), async (c) => {
    const search = (c.req.query("search") ?? "").trim();
    const organizations = await authProvider.searchOrganisations(
      search.length >= QUERY_MIN_LENGTH ? search : "",
      ADMIN_ORGANIZATIONS_LIMIT,
      c.req.query("sandboxes") === "only" ? await listSandboxOrganizationIds() : undefined,
    );
    return c.json({ success: true, data: await withSandboxInfo(organizations) });
  })
  .get(
    "/organizations/:orgId/users",
    requireAuth,
    requireRole(...PLATFORM_STAFF_ROLES),
    async (c) => {
      const users = await authProvider.listOrganisationUsers(c.req.param("orgId"));
      return c.json({ success: true, data: users });
    },
  );
