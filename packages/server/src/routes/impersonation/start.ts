import {
  PLATFORM_ADMIN_ROLE,
  PLATFORM_MODERATOR_ROLE,
  PLATFORM_STAFF_ROLES,
  impersonationStartRequestSchema,
  type ImpersonationStartResult,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { authProvider } from "../../auth";
import { proxiedClientAddress } from "../../lib/client-address";
import {
  IMPERSONATION_PASSWORD_INVALID_MESSAGE,
  IMPERSONATION_PASSWORD_RATE_LIMIT_MAX_ENTRIES,
  IMPERSONATION_PASSWORD_RATE_LIMIT_REQUESTS,
  IMPERSONATION_PASSWORD_RATE_LIMIT_WINDOW_MS,
  IMPERSONATION_PASSWORD_TOO_MANY_ATTEMPTS_MESSAGE,
} from "../../lib/constants/auth";
import { startImpersonationSession } from "../../lib/impersonation-sessions";
import { createRateLimiter } from "../../lib/public-api/rate-limit";
import {
  getUserContact,
  getUserRole,
  requireAuth,
  requireRole,
  signImpersonationToken,
  type AppEnv,
} from "../../middleware/auth";

const consumePasswordAttempt = createRateLimiter({
  requests: IMPERSONATION_PASSWORD_RATE_LIMIT_REQUESTS,
  windowMs: IMPERSONATION_PASSWORD_RATE_LIMIT_WINDOW_MS,
  maxEntries: IMPERSONATION_PASSWORD_RATE_LIMIT_MAX_ENTRIES,
});

export const startImpersonationRoute = new Hono<AppEnv>().post(
  "/impersonate/:userId",
  requireAuth,
  requireRole(...PLATFORM_STAFF_ROLES),
  async (c) => {
    const targetUserId = c.req.param("userId");
    const adminUserId = c.get("userId");
    const request = impersonationStartRequestSchema.safeParse(await c.req.json().catch(() => ({})));
    if (!request.success) {
      return c.json({ success: false, message: "Invalid request." }, 400);
    }
    const { allowsEdits, password } = request.data;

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

    if (allowsEdits) {
      if (!consumePasswordAttempt(adminUserId).allowed) {
        const refused: ImpersonationStartResult = {
          success: false,
          errorCode: "tooManyAttempts",
          message: IMPERSONATION_PASSWORD_TOO_MANY_ATTEMPTS_MESSAGE,
        };
        return c.json(refused);
      }
      const isVerified =
        !!password &&
        !!admin.email &&
        (await authProvider.isCurrentPassword({
          userId: adminUserId,
          email: admin.email,
          password,
          clientAddress: proxiedClientAddress(c),
        }));
      if (!isVerified) {
        const refused: ImpersonationStartResult = {
          success: false,
          errorCode: "invalidPassword",
          message: IMPERSONATION_PASSWORD_INVALID_MESSAGE,
        };
        return c.json(refused);
      }
    }

    const sessionGuid = await startImpersonationSession({
      adminUserId,
      adminEmail: admin.email,
      targetUserId,
      targetEmail: target.email,
      allowsEdits,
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
        allowsEdits,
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
