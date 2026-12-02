import { Hono } from "hono";
import {
  deleteUserAppData,
  loadAccountDeletionPlan,
  purgeOrganizationOwnedOnlyByUser,
} from "../../lib/account-deletion";
import { ACCOUNT_DELETION_UNAVAILABLE_RESPONSE } from "../../lib/constants/auth";
import { ActiveSubscriptionError } from "../../lib/org-purge";
import {
  isPlatformStaff,
  rejectAccountChangesWhileImpersonating,
  requireAuth,
  type AppEnv,
} from "../../middleware/auth";

export const meAccountDeletionRoute = new Hono<AppEnv>()
  .get("/account-deletion", requireAuth, async (c) => {
    const userId = c.get("userId");
    const data = await loadAccountDeletionPlan(userId, await isPlatformStaff(userId));
    return c.json({ success: true, data });
  })
  .delete(
    "/account/organizations/:orgId/data",
    requireAuth,
    rejectAccountChangesWhileImpersonating,
    async (c) => {
      const userId = c.get("userId");
      const plan = await loadAccountDeletionPlan(userId, await isPlatformStaff(userId));
      if (!plan) return c.json(ACCOUNT_DELETION_UNAVAILABLE_RESPONSE, 404);
      const organization = plan.organizations.find(
        (candidate) => candidate.id === c.req.param("orgId"),
      );
      if (!organization?.isDeletedWithAccount) {
        return c.json(
          { success: false, message: "Only an organization you alone own is deleted with your account." },
          409,
        );
      }
      try {
        await purgeOrganizationOwnedOnlyByUser(userId, organization.id);
      } catch (error) {
        if (error instanceof ActiveSubscriptionError) {
          return c.json({ success: false, message: error.message }, 409);
        }
        throw error;
      }
      return c.json({ success: true, data: null });
    },
  )
  .delete("/account", requireAuth, rejectAccountChangesWhileImpersonating, async (c) => {
    const userId = c.get("userId");
    const plan = await loadAccountDeletionPlan(userId, await isPlatformStaff(userId));
    if (!plan) return c.json(ACCOUNT_DELETION_UNAVAILABLE_RESPONSE, 404);
    if (plan.organizations.length > 0) {
      return c.json(
        { success: false, message: "Leave or delete your organizations before deleting your account." },
        409,
      );
    }
    await deleteUserAppData(userId);
    return c.json({ success: true, data: null });
  });
