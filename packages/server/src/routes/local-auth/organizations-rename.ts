import { Hono } from "hono";
import { organizationNameFormSchema } from "@magic-vault/shared";
import { getOwnAuth } from "../../auth/own-auth-instance";
import {
  requireAuth,
  requireOrg,
  requireOrgRole,
  type AppEnv,
} from "../../middleware/auth";
import { authErrorResponse } from "./shared";

export const renameOrganizationRoute = new Hono<AppEnv>().put(
  "/organizations",
  requireAuth,
  requireOrg,
  requireOrgRole("owner", "admin"),
  async (c) => {
    const parsed = organizationNameFormSchema.safeParse(await c.req.json().catch(() => ({})));
    if (!parsed.success) {
      return c.json({ success: false, message: "A valid name is required." }, 400);
    }
    try {
      const organisation = await getOwnAuth().updateOrganisation(c.get("orgId"), {
        actorUserId: c.get("userId"),
        name: parsed.data.name,
      });
      return c.json({ success: true, data: organisation });
    } catch (err) {
      const { message, status } = authErrorResponse(err);
      return c.json({ success: false, message }, status);
    }
  },
);
