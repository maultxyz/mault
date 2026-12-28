import assert from "node:assert/strict";
import { test } from "node:test";
import {
  canPickAssignedOrder,
  isOrderClaimableForBatch,
  pickAssignmentState,
  type BusinessAccess,
} from "@magic-vault/shared";
import { pickAssigneeChangeFailure, pickAssignmentFailure } from "../src/lib/pick-assignment";

const member = { canAssignPicks: false } as BusinessAccess;
const manager = { canAssignPicks: true } as BusinessAccess;
const pick = (assignedToUserId: string | null) => ({ id: 1, guid: "g", name: "Pick", assignedToUserId });

test("anyone can pick an unassigned pick or their own, nobody picks someone else's", () => {
  assert.equal(pickAssignmentFailure(pick(null), "me", "pick", member), null);
  assert.equal(pickAssignmentFailure(pick("me"), "me", "pick", member), null);
  assert.notEqual(pickAssignmentFailure(pick("other"), "me", "pick", member), null);
  assert.notEqual(pickAssignmentFailure(pick("other"), "me", "pick", manager), null);
});

test("only people who can assign picks manage a pick assigned to someone else", () => {
  assert.notEqual(pickAssignmentFailure(pick("other"), "me", "manage", member), null);
  assert.equal(pickAssignmentFailure(pick("other"), "me", "manage", manager), null);
});

test("clients read the assignment the same way", () => {
  assert.equal(pickAssignmentState({ assignedToUserId: null }, "me"), "unassigned");
  assert.equal(pickAssignmentState({ assignedToUserId: "me" }, "me"), "mine");
  assert.equal(pickAssignmentState({ assignedToUserId: "other" }, "me"), "someoneElse");
  assert.equal(canPickAssignedOrder({ assignedToUserId: undefined }, "me"), true);
  assert.equal(canPickAssignedOrder({ assignedToUserId: null }, "me"), false);
  assert.equal(canPickAssignedOrder({ assignedToUserId: "me" }, "me"), true);
  assert.equal(isOrderClaimableForBatch({ assignedToUserId: null }, "me"), true);
  assert.equal(isOrderClaimableForBatch({ assignedToUserId: "other" }, "me"), false);
  assert.equal(isOrderClaimableForBatch({ assignedToUserId: undefined }, "me"), true);
});

test("people without the assign permission only take picks themselves, others assign anyone on the list", () => {
  const assignees = [{ userId: "me", name: "Me" }, { userId: "other", name: "Other" }];
  assert.equal(pickAssigneeChangeFailure(pick(null), "me", "me", member, assignees), null);
  assert.equal(pickAssigneeChangeFailure(pick("me"), "me", null, member, assignees), null);
  assert.notEqual(pickAssigneeChangeFailure(pick(null), "me", "other", member, assignees), null);
  assert.notEqual(pickAssigneeChangeFailure(pick("other"), "me", "me", member, assignees), null);
  assert.equal(pickAssigneeChangeFailure(pick("other"), "me", "me", manager, assignees), null);
  assert.equal(pickAssigneeChangeFailure(pick("me"), "me", "other", manager, assignees), null);
  assert.equal(pickAssigneeChangeFailure(pick("other"), "me", null, manager, assignees), null);
  assert.notEqual(pickAssigneeChangeFailure(pick(null), "me", "stranger", manager, assignees), null);
});
