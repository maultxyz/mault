import {
  CARD_EMBEDDING_DIMENSIONS,
  adminAppSettingsSchema,
  reviewAutoCheckRequestSchema,
} from "@magic-vault/shared";
import assert from "node:assert/strict";
import { test } from "node:test";

const scanId = "00000000-0000-4000-8000-000000000001";

test("auto-check requests without client inputs stay valid for older apps", () => {
  assert.equal(reviewAutoCheckRequestSchema.safeParse({ scanIds: [scanId] }).success, true);
});

test("auto-check accepts a client embedding of the catalog size", () => {
  const parsed = reviewAutoCheckRequestSchema.safeParse({
    scanIds: [scanId],
    clientInputs: [{ scanId, embedding: new Array(CARD_EMBEDDING_DIMENSIONS).fill(0.1) }],
  });
  assert.equal(parsed.success, true);
});

test("auto-check refuses a client embedding of another size", () => {
  const parsed = reviewAutoCheckRequestSchema.safeParse({
    scanIds: [scanId],
    clientInputs: [{ scanId, embedding: [0.1, 0.2] }],
  });
  assert.equal(parsed.success, false);
});

test("app settings only take client or server for vision work", () => {
  const settings = {
    shareLinkLengths: {},
    limits: { storageLocationsPerOrg: 10 },
    dataSections: {
      scanPhotos: true,
      scanDiagnostics: true,
      changeHistory: true,
      priceHistory: true,
      scanStats: true,
      restorableDeletes: true,
      matchValidation: true,
    },
  };
  const visionWorkError = (visionWork: unknown) =>
    adminAppSettingsSchema
      .safeParse({ ...settings, visionWork })
      .error?.issues.some((issue) => issue.path[0] === "visionWork") ?? false;
  assert.equal(visionWorkError({ embedding: "client", ocr: "server" }), false);
  assert.equal(visionWorkError({ embedding: "gpu", ocr: "server" }), true);
});

test("app settings from apps without the match confidence switch are accepted", () => {
  const issueFields = (extra: object) =>
    adminAppSettingsSchema.safeParse(extra).error?.issues.map((issue) => issue.path[0]) ?? [];
  assert.ok(!issueFields({}).includes("showsMatchConfidence"));
  assert.ok(!issueFields({ showsMatchConfidence: false }).includes("showsMatchConfidence"));
  assert.ok(issueFields({ showsMatchConfidence: "off" }).includes("showsMatchConfidence"));
});
