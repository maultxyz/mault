import assert from "node:assert/strict";
import { test } from "node:test";
import { getPaidPlanPrices, isBillingEnabled } from "../src/lib/stripe";
import { billingRouter } from "../src/routes/billing";

function withSelfHostedWithoutStripe(t: { after: (fn: () => void) => void }) {
  const previous = { hosting: process.env.MAULT_HOSTING, stripe: process.env.STRIPE_SECRET_KEY };
  process.env.MAULT_HOSTING = "self";
  delete process.env.STRIPE_SECRET_KEY;
  t.after(() => {
    for (const [key, value] of [["MAULT_HOSTING", previous.hosting], ["STRIPE_SECRET_KEY", previous.stripe]]) {
      if (value === undefined) delete process.env[key!]; else process.env[key!] = value;
    }
  });
}

test("billing status stays reachable without Stripe so feature flags resolve on self-hosted instances", async (t) => {
  withSelfHostedWithoutStripe(t);
  assert.equal(isBillingEnabled(), false);
  const status = await billingRouter.request("/");
  assert.equal(status.status, 401);
});

test("checkout, portal and subscription sync stay refused without Stripe", async (t) => {
  withSelfHostedWithoutStripe(t);
  const headers = { Authorization: "Bearer token", "X-Org-Id": "org-a" };
  for (const path of ["/checkout", "/portal", "/sync"]) {
    const response = await billingRouter.request(path, { method: "POST", headers });
    assert.equal(response.status, 404, path);
  }
});

test("paid plan prices are empty without Stripe", async (t) => {
  withSelfHostedWithoutStripe(t);
  assert.deepEqual(await getPaidPlanPrices(), {
    enthusiast: { month: null, year: null },
    business: { month: null, year: null },
  });
});
