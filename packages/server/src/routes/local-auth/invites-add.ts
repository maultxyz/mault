import { Hono } from "hono";
import { authProvider } from "../../auth";
import { inviteCaptureStorage } from "../../auth/invite-capture";
import { getOwnAuth } from "../../auth/own-auth-instance";
import { getWebUrl } from "../../lib/constants/urls";
import type { InviteCapture } from "../../lib/interfaces/auth";
import {
  rejectAccountChangesWhileImpersonating,
  requireAuth,
  requireOrg,
  requireOrgRole,
  type AppEnv,
} from "../../middleware/auth";
import { enforceRateLimit } from "own-auth";
import { getOwnAuthRateLimitStore } from "../../auth/own-auth-rate-limits";
import {
  LOCAL_AUTH_INVITE_RATE_LIMIT_KEY_PREFIX,
  LOCAL_AUTH_INVITE_RATE_LIMIT_REQUESTS,
  LOCAL_AUTH_INVITE_RATE_LIMIT_WINDOW_MS,
} from "../../lib/constants/auth";
import { authErrorResponse } from "./shared";
import type { OrgRole } from "@magic-vault/shared";

export const addInviteRoute = new Hono<AppEnv>().post(
  "/invites",
  requireAuth,
  rejectAccountChangesWhileImpersonating,
  requireOrg,
  requireOrgRole("owner", "admin"),
  async (c) => {
    const { email, role } = await c.req.json<{
      email?: string;
      role?: OrgRole;
    }>();
    if (!email) {
      return c.json({ success: false, message: "Email is required." }, 400);
    }
    try {
      await enforceRateLimit(getOwnAuthRateLimitStore(), {
        key: `${LOCAL_AUTH_INVITE_RATE_LIMIT_KEY_PREFIX}${c.get("userId")}`,
        limit: LOCAL_AUTH_INVITE_RATE_LIMIT_REQUESTS,
        windowMs: LOCAL_AUTH_INVITE_RATE_LIMIT_WINDOW_MS,
      });
      const capture: InviteCapture = {};

      const result = await inviteCaptureStorage.run(capture, () =>
        getOwnAuth().inviteMember({
          organisationId: c.get("orgId"),
          email,
          role,
          invitedByUserId: c.get("userId"),
        }),
      );
      const webUrl = getWebUrl();
      let inviteUrl: string | null = null;
      if (capture.token) {
        const orgName = await authProvider.getOrganisationName(c.get("orgId"));
        const params = new URLSearchParams({ token: capture.token, org: orgName });
        inviteUrl = `${webUrl}/auth/join?${params.toString()}`;
      }
      return c.json({
        success: true,
        data: {
          invitation: result.invitation,
          inviteUrl,
          emailSent: capture.emailSent ?? false,
        },
      });
    } catch (err) {
      const { message, status } = authErrorResponse(err);
      return c.json({ success: false, message }, status);
    }
  },
);
