import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BUSINESS_PERMISSION_GROUPS,
  BUSINESS_PERMISSION_KEYS,
  DEFAULT_BUSINESS_PERMISSIONS,
  effectiveBusinessPermissions,
  grantedPermissionCounts,
  mergeBusinessPermissionsUpdate,
  toBusinessPermissions,
} from "@magic-vault/shared";

const basic = { viewCosts: false, acceptIntake: false, fulfilOrders: false, viewActivity: false };

test("every permission is in exactly one stage group", () => {
  const grouped = BUSINESS_PERMISSION_GROUPS.flatMap((group) => group.permissions);
  assert.deepEqual([...grouped].sort(), [...BUSINESS_PERMISSION_KEYS].sort());
});

test("shops that never saved permissions get the defaults", () => {
  assert.deepEqual(toBusinessPermissions(undefined), DEFAULT_BUSINESS_PERMISSIONS);
});

test("detailed permissions follow the ones stored before they existed", () => {
  const nothing = toBusinessPermissions(basic);
  assert.deepEqual(
    BUSINESS_PERMISSION_KEYS.filter((key) => nothing[key]),
    ["openIntake", "runSpotChecks"],
  );
  const costs = toBusinessPermissions({ ...basic, viewCosts: true });
  assert.equal(costs.editCosts, true);
  assert.equal(costs.viewSales, true);
  assert.equal(costs.managePricing, false);
  assert.equal(toBusinessPermissions({ ...basic, acceptIntake: true }).cancelIntake, true);
  const orders = toBusinessPermissions({ ...basic, fulfilOrders: true });
  assert.equal(orders.completePicks && orders.cancelPicks && orders.manageReservations, true);
  assert.equal(orders.assignPicks, false);
});

test("a stored detailed choice wins over the one it follows", () => {
  assert.equal(toBusinessPermissions({ ...basic, fulfilOrders: true, cancelPicks: false }).cancelPicks, false);
});

test("a store app save keeps detailed choices unless it changes what they follow", () => {
  const stored = toBusinessPermissions({ ...basic, fulfilOrders: true, cancelPicks: false, managePricing: true });
  const unchanged = mergeBusinessPermissionsUpdate(stored, { ...basic, fulfilOrders: true });
  assert.deepEqual(unchanged, stored);
  const turnedOff = mergeBusinessPermissionsUpdate(stored, basic);
  assert.equal(turnedOff.completePicks, false);
  assert.equal(turnedOff.manageReservations, false);
  assert.equal(turnedOff.managePricing, true);
  assert.deepEqual(mergeBusinessPermissionsUpdate(stored, undefined), stored);
});

test("permissions that need another one count only while it is on", () => {
  const permissions = { ...toBusinessPermissions(basic), managePricing: true, completePicks: true, manageReservations: true };
  const effective = effectiveBusinessPermissions(permissions);
  assert.equal(effective.managePricing, false);
  assert.equal(effective.completePicks, false);
  assert.equal(effective.manageReservations, true);
  assert.deepEqual(
    grantedPermissionCounts(permissions).map(({ stage, count }) => [stage, count]),
    [["intake", 1], ["orders", 1], ["reports", 1]],
  );
});
