import assert from "node:assert/strict";
import { test } from "node:test";
import { lockedOrganizationMembershipLimit } from "../src/lib/organization-membership-order";

const limitsByOrgId: Record<string, number | null> = {
  free: 1,
  secondFree: 1,
  enthusiast: 1,
  business: null,
  secondBusiness: null,
};
const limitOf = (orgId: string) => limitsByOrgId[orgId] ?? null;

test("a free organization plus any number of business organizations stay unlocked", () => {
  const orgIds = ["business", "free", "secondBusiness"];
  for (const orgId of orgIds) {
    assert.equal(lockedOrganizationMembershipLimit(orgId, orgIds, limitOf), null);
  }
});

test("a later free or enthusiast organization is locked behind the first one", () => {
  const orgIds = ["free", "business", "enthusiast", "secondFree"];
  assert.equal(lockedOrganizationMembershipLimit("free", orgIds, limitOf), null);
  assert.equal(lockedOrganizationMembershipLimit("enthusiast", orgIds, limitOf), 1);
  assert.equal(lockedOrganizationMembershipLimit("secondFree", orgIds, limitOf), 1);
});

test("leaving the earlier limited organization unlocks the next one", () => {
  assert.equal(
    lockedOrganizationMembershipLimit("secondFree", ["business", "secondFree"], limitOf),
    null,
  );
});

test("an organization missing from the membership list counts as the newest", () => {
  assert.equal(lockedOrganizationMembershipLimit("secondFree", ["free"], limitOf), 1);
  assert.equal(lockedOrganizationMembershipLimit("secondFree", [], limitOf), null);
});

test("a limit of zero locks every limited organization", () => {
  assert.equal(lockedOrganizationMembershipLimit("free", ["free"], () => 0), 0);
});
