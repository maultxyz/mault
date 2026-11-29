import assert from "node:assert/strict";
import { test } from "node:test";
import {
  defaultFeatureFlagSettings,
  isFeatureFlagOn,
  resolveFeatureFlags,
  withFeatureFlagDefaults,
} from "@magic-vault/shared";

const member = { orgId: "org-a", isStaff: false };
const staff = { orgId: "org-b", isStaff: true };

test("new flags start off for everyone", () => {
  const flags = resolveFeatureFlags(defaultFeatureFlagSettings(), staff);
  assert.equal(Object.values(flags).every((isOn) => isOn === false), true);
});

test("each rollout reaches only its audience", () => {
  assert.equal(isFeatureFlagOn({ rollout: "off", organizationIds: ["org-a"] }, staff), false);
  assert.equal(isFeatureFlagOn({ rollout: "staff", organizationIds: [] }, staff), true);
  assert.equal(isFeatureFlagOn({ rollout: "staff", organizationIds: ["org-a"] }, member), false);
  assert.equal(isFeatureFlagOn({ rollout: "organizations", organizationIds: ["org-a"] }, member), true);
  assert.equal(isFeatureFlagOn({ rollout: "organizations", organizationIds: ["org-c"] }, member), false);
  assert.equal(isFeatureFlagOn({ rollout: "organizations", organizationIds: [] }, staff), true);
  assert.equal(isFeatureFlagOn({ rollout: "organizations", organizationIds: ["org-a"] }, { orgId: null, isStaff: false }), false);
  assert.equal(isFeatureFlagOn({ rollout: "everyone", organizationIds: [] }, member), true);
});

test("stored settings keep unknown flags off", () => {
  const settings = withFeatureFlagDefaults({});
  assert.deepEqual(settings.marketplaceListings, { rollout: "off", organizationIds: [] });
});
