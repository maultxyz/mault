import {
  PLATFORM_ADMIN_ROLE,
  PLATFORM_MODERATOR_ROLE,
  PLATFORM_STAFF_ROLES,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { authProvider } from "../../auth";
import { startImpersonationSession } from "../../lib/impersonation-sessions";
import {
  getUserContact,
  getUserRole,
  requireAuth,
  requireRole,
  signImpersonationToken,
  type AppEnv,
} from "../../middleware/auth";

export const startImpersonationRoute = new Hono<AppEnv>().post(
  "/impersonate/:userId",
  requireAuth,
  requireRole(...PLATFORM_STAFF_ROLES),
  async (c) => {
    const targetUserId = c.req.param("userId");
    const adminUserId = c.get("userId");

    if (targetUserId === adminUserId) {
      return c.json(
        { success: false, message: "You can't impersonate yourself." },
        400,
      );
    }

    const [target, targetRole, orgs, admin] = await Promise.all([
      getUserContact(targetUserId),
      getUserRole(targetUserId),
      authProvider.listUserOrganisations(targetUserId),
      getUserContact(adminUserId),
    ]);
    if (!target.email) {
      return c.json({ success: false, message: "User not found." }, 404);
    }
    if (targetRole === PLATFORM_ADMIN_ROLE) {
      return c.json(
        { success: false, message: "Can't impersonate another admin." },
        403,
      );
    }
    if (
      targetRole === PLATFORM_MODERATOR_ROLE &&
      c.get("userRole") !== PLATFORM_ADMIN_ROLE
    ) {
      return c.json(
        { success: false, message: "Can't impersonate another moderator." },
        403,
      );
    }

    const sessionGuid = await startImpersonationSession({
      adminUserId,
      adminEmail: admin.email,
      targetUserId,
      targetEmail: target.email,
    });
    const { token, expiresAt } = await signImpersonationToken(
      adminUserId,
      targetUserId,
      sessionGuid,
    );

    return c.json({
      success: true,
      data: {
        token,
        expiresAt: expiresAt.toISOString(),
        user: {
          id: targetUserId,
          name: target.name,
          email: target.email,
          role: targetRole,
        },
        orgs,
      },
    });
  },
);
