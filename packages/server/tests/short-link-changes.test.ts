import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import type { Transaction } from "../src/db";
import { runAfterCommitCallbacks, trackAfterCommitCallbacks } from "../src/db/after-commit";
import {
  deleteShortLinksAfterCommit,
  registerShortLinksAfterCommit,
  waitForShortLinkChanges,
} from "../src/lib/short-link-changes";

const originalFetch = globalThis.fetch;
const originalEnvironment = { ...process.env };
let calls: string[] = [];

beforeEach(() => {
  calls = [];
  process.env.SHORT_LINK_BASE_URL = "https://short.example";
  process.env.SHORTENER_URL = "https://short.example";
  process.env.SHORTENER_API_SECRET = "test-secret";
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  process.env = { ...originalEnvironment };
});

function openTransaction(): Transaction {
  const tx = {} as Transaction;
  trackAfterCommitCallbacks(tx);
  return tx;
}

test("the shortener is only called once the transaction committed", async () => {
  globalThis.fetch = async (input) => {
    calls.push(new URL(String(input)).pathname);
    return Response.json({ success: true });
  };
  const tx = openTransaction();
  registerShortLinksAfterCommit(tx, [{ code: "abc123", targetPath: "/watch/x", expiresAt: null }]);
  await waitForShortLinkChanges();
  assert.equal(calls.length, 0);
  runAfterCommitCallbacks(tx);
  await waitForShortLinkChanges();
  assert.equal(calls.length, 1);
});

test("a delete waits for a retried register of the same code, so the link stays deleted", async () => {
  let registerAttempts = 0;
  globalThis.fetch = async (input) => {
    const path = new URL(String(input)).pathname;
    if (!path.includes("delete") && ++registerAttempts === 1) return new Response("down", { status: 503 });
    calls.push(path.includes("delete") ? "delete" : "register");
    return Response.json({ success: true });
  };
  const keepAlive = setInterval(() => {}, 1_000);
  const tx = openTransaction();
  registerShortLinksAfterCommit(tx, [{ code: "abc123", targetPath: "/watch/x", expiresAt: null }]);
  deleteShortLinksAfterCommit(tx, ["abc123"]);
  runAfterCommitCallbacks(tx);
  await waitForShortLinkChanges();
  clearInterval(keepAlive);
  assert.deepEqual(calls, ["register", "delete"]);
});
