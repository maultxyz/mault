import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { authQuery, db } from "../../db";
import { orgBilling } from "../../db/schema";
import { hasActiveSubscription } from "../../lib/billing-status";
import { SANDBOX_CHECKOUT_REFUSED_MESSAGE } from "../../lib/constants/sandbox-organizations";
import { isSandboxOrganization } from "../../lib/sandbox-organizations/lookup";
import { findPlanPriceId, getStripe } from "../../lib/stripe";
import { syncOrgBillingFromStripe } from "../../lib/stripe-billing-sync";
import {
  rejectAccountChangesWhileImpersonating,
  getUserContact,
  requireAuth,
  requireOrgWhileMembershipLocked,
  requireOrgRole,
  type AppEnv,
} from "../../middleware/auth";
import { checkoutInputSchema, webUrl } from "./shared";

export const checkoutBillingRoute = new Hono<AppEnv>().post(
  "/checkout",
  requireAuth,
  rejectAccountChangesWhileImpersonating,
  requireOrgWhileMembershipLocked,
  requireOrgRole("owner", "admin"),
  async (c) => {
    const orgId = c.get("orgId");
    const userId = c.get("userId");
    const input = checkoutInputSchema.safeParse(
      await c.req.json().catch(() => ({})),
    );
    if (!input.success) {
      return c.json({ success: false, message: "Invalid input." }, 400);
    }
    const priceId = findPlanPriceId(input.data.plan, input.data.interval);
    if (!priceId) {
      return c.json(
        {
          success: false,
          message: "This plan or billing interval is not available.",
        },
        400,
      );
    }
    if (await isSandboxOrganization(orgId)) {
      return c.json({ success: false, message: SANDBOX_CHECKOUT_REFUSED_MESSAGE }, 409);
    }
    try {
      const existing = await authQuery(c.get("jwtClaims"), (tx) =>
        tx.query.orgBilling.findFirst({
          where: eq(orgBilling.orgId, orgId),
          columns: { stripeCustomerId: true, status: true },
        }),
      );
      const subscriptionInStripe = existing?.stripeCustomerId
        ? await syncOrgBillingFromStripe(orgId, existing.stripeCustomerId)
        : null;
      if (
        hasActiveSubscription(existing?.status) ||
        hasActiveSubscription(subscriptionInStripe?.status)
      ) {
        return c.json(
          {
            success: false,
            message:
              "This organization already has a subscription. Change plans from Manage billing.",
          },
          409,
        );
      }
      let stripeCustomerId = existing?.stripeCustomerId;
      if (!stripeCustomerId) {
        const { email } = await getUserContact(userId);
        const customer = await getStripe().customers.create({
          email: email ?? undefined,
          metadata: { orgId },
        });
        await db
          .insert(orgBilling)
          .values({ orgId, stripeCustomerId: customer.id })
          .onConflictDoUpdate({
            target: [orgBilling.orgId],
            set: { stripeCustomerId: customer.id, updatedAt: new Date() },
          });
        stripeCustomerId = customer.id;
      }

      const session = await getStripe().checkout.sessions.create({
        mode: "subscription",
        customer: stripeCustomerId,
        client_reference_id: orgId,
        metadata: { orgId },
        subscription_data: { metadata: { orgId } },
        line_items: [{ price: priceId, quantity: 1 }],
        allow_promotion_codes: true,
        tax_id_collection: { enabled: true },
        automatic_tax: { enabled: true },
        customer_update: { name: "auto", address: "auto" },
        success_url: `${webUrl()}/app/settings/billing?billing=success`,
        cancel_url: `${webUrl()}/app/settings/billing?billing=cancelled`,
      });

      if (!session.url) {
        return c.json(
          { success: false, message: "Failed to create checkout session." },
          500,
        );
      }
      return c.json({ success: true, message: "Created.", data: { url: session.url } });
    } catch (err) {
      console.error(err);
      return c.json({ success: false, message: "Stripe error." }, 500);
    }
  },
);
