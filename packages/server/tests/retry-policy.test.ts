import assert from "node:assert/strict";
import test from "node:test";
import {
  isRetryableIdentifyError,
  isRetryableRequestError,
  isStreamRefusedStatus,
  requestRetryDelayMs,
  STREAM_RECONNECT_MAX_DELAY_MS,
  STREAM_REFUSED_RECONNECT_MAX_DELAY_MS,
  streamReconnectDelayMs,
} from "@magic-vault/shared";

const withStatus = (status: number) => Object.assign(new Error("failed"), { status });

test("only network errors and gateway answers are retried", () => {
  for (const status of [502, 503, 504]) assert.equal(isRetryableRequestError(withStatus(status)), true);
  for (const status of [400, 401, 404, 409, 429, 500]) assert.equal(isRetryableRequestError(withStatus(status)), false);
  assert.equal(isRetryableRequestError(new TypeError("Failed to fetch")), true);
  assert.equal(isRetryableRequestError(new Error("Not found.")), false);
  assert.equal(isRetryableIdentifyError(withStatus(503)), true);
  assert.equal(isRetryableIdentifyError(withStatus(500)), false);
});

test("reconnect delays grow, stay random and wait longest after a refusal", () => {
  assert.equal(streamReconnectDelayMs(0, false, () => 0), 2_500);
  assert.equal(streamReconnectDelayMs(0, false, () => 1), 5_000);
  assert.equal(streamReconnectDelayMs(20, false, () => 1), STREAM_RECONNECT_MAX_DELAY_MS);
  assert.equal(streamReconnectDelayMs(20, true, () => 1), STREAM_REFUSED_RECONNECT_MAX_DELAY_MS);
  assert.ok(requestRetryDelayMs(1, () => 0) >= 1_000);
});

test("a stream is refused by client errors except those that ask to wait", () => {
  for (const status of [401, 402, 403, 404]) assert.equal(isStreamRefusedStatus(status), true);
  for (const status of [0, 408, 429, 502]) assert.equal(isStreamRefusedStatus(status), false);
});
