import assert from "node:assert/strict";
import { test } from "node:test";
import { planMobileSetupSteps, shouldAutoStartMobileSetup } from "@magic-vault/shared";

test("setup includes the collection step only when the organization has no collection", () => {
  assert.deepEqual(planMobileSetupSteps({ hasCollectionAtStart: false }), ["welcome", "collection", "camera", "done"]);
  assert.deepEqual(planMobileSetupSteps({ hasCollectionAtStart: true }), ["welcome", "camera", "done"]);
});

test("setup starts on its own only for new organizations with the flag on", () => {
  const newOrganization = { isEnabled: true, hasCompletedSetup: false, organizationCardCount: 0 };
  assert.equal(shouldAutoStartMobileSetup(newOrganization), true);
  assert.equal(shouldAutoStartMobileSetup({ ...newOrganization, isEnabled: false }), false);
  assert.equal(shouldAutoStartMobileSetup({ ...newOrganization, hasCompletedSetup: true }), false);
  assert.equal(shouldAutoStartMobileSetup({ ...newOrganization, organizationCardCount: 12 }), false);
  assert.equal(shouldAutoStartMobileSetup({ ...newOrganization, organizationCardCount: null }), false);
});
