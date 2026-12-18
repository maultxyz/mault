import assert from "node:assert/strict";
import { test } from "node:test";
import type { Transaction } from "../src/db";
import {
  afterTransactionCommit,
  runAfterCommitCallbacks,
  trackAfterCommitCallbacks,
} from "../src/db/after-commit";

test("callbacks on a tracked transaction wait for the commit", () => {
  const tx = {} as Transaction;
  const calls: string[] = [];
  trackAfterCommitCallbacks(tx);
  afterTransactionCommit(tx, () => calls.push("first"));
  afterTransactionCommit(tx, () => calls.push("second"));
  assert.deepEqual(calls, []);
  runAfterCommitCallbacks(tx);
  assert.deepEqual(calls, ["first", "second"]);
  runAfterCommitCallbacks(tx);
  assert.deepEqual(calls, ["first", "second"]);
});

test("callbacks on an untracked transaction run at once", () => {
  const calls: string[] = [];
  afterTransactionCommit({} as Transaction, () => calls.push("now"));
  assert.deepEqual(calls, ["now"]);
});

test("a failing callback does not stop the others", () => {
  const tx = {} as Transaction;
  const calls: string[] = [];
  const originalConsoleError = console.error;
  console.error = () => undefined;
  trackAfterCommitCallbacks(tx);
  afterTransactionCommit(tx, () => {
    throw new Error("boom");
  });
  afterTransactionCommit(tx, () => calls.push("after"));
  runAfterCommitCallbacks(tx);
  console.error = originalConsoleError;
  assert.deepEqual(calls, ["after"]);
});
