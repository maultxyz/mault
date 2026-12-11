import assert from "node:assert/strict";
import { test } from "node:test";
import { isSameSiteLocalRequest } from "../src/lib/pi-link-device/local-client-guard";

test("the Pi's own page may read and change calibration from its local address", () => {
  assert.equal(isSameSiteLocalRequest("GET", { host: "mault.local" }), true);
  assert.equal(isSameSiteLocalRequest("GET", { host: "192.168.1.40" }), true);
  assert.equal(isSameSiteLocalRequest("GET", { host: "[fe80::1]" }), true);
  assert.equal(isSameSiteLocalRequest("GET", { host: "mault" }), true);
  assert.equal(
    isSameSiteLocalRequest("PUT", { host: "mault.local", origin: "http://mault.local:8080" }),
    true,
  );
  assert.equal(
    isSameSiteLocalRequest("GET", { host: "192.168.1.40", origin: "http://192.168.1.40", upgrade: "websocket" }),
    true,
  );
  assert.equal(isSameSiteLocalRequest("POST", { host: "mault.local", secFetchSite: "same-origin" }), true);
});

test("other websites and rebound domain names cannot drive the sorter", () => {
  assert.equal(isSameSiteLocalRequest("GET", { host: "evil.example.com" }), false);
  assert.equal(isSameSiteLocalRequest("GET", { host: undefined }), false);
  assert.equal(
    isSameSiteLocalRequest("PUT", { host: "mault.local", origin: "https://evil.example.com" }),
    false,
  );
  assert.equal(
    isSameSiteLocalRequest("GET", { host: "mault.local", origin: "https://evil.example.com", upgrade: "websocket" }),
    false,
  );
  assert.equal(isSameSiteLocalRequest("DELETE", { host: "mault.local" }), false);
  assert.equal(isSameSiteLocalRequest("POST", { host: "mault.local", secFetchSite: "cross-site" }), false);
});
