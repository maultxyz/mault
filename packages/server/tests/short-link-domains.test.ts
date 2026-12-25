import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import {
  adminAppSettingsSchema,
  parseShortLinkBaseUrls,
  resolveShortLinkBaseUrl,
  shopCatalogRequestSchema,
  shortLinkDomainName,
  shortLinkDomainUseOf,
} from "@magic-vault/shared";
import { getShortLinkBaseUrl } from "../src/lib/constants/urls";
import {
  billingShortLinkDomains,
  configuredShortLinkBaseUrl,
  shortLinkBaseUrlFor,
} from "../src/lib/short-link-domains";
import { shortLinkUrlFor } from "../src/lib/shortener-client";

const originalSetting = process.env.SHORT_LINK_BASE_URL;

beforeEach(() => {
  process.env.SHORT_LINK_BASE_URL = "https://links.example, trades.example/";
});

afterEach(() => {
  if (originalSetting === undefined) delete process.env.SHORT_LINK_BASE_URL;
  else process.env.SHORT_LINK_BASE_URL = originalSetting;
});

test("the domain list tolerates spaces, missing schemes, trailing slashes, blanks and repeats", () => {
  assert.deepEqual(
    parseShortLinkBaseUrls(" https://a.example/ ,b.example,, https://a.example,http://localhost:3003"),
    ["https://a.example", "https://b.example", "http://localhost:3003"],
  );
  assert.deepEqual(parseShortLinkBaseUrls(undefined), []);
  assert.equal(shortLinkDomainName("https://a.example"), "a.example");
});

test("the first preferred domain that is still configured wins, else the first in the list", () => {
  const baseUrls = ["https://a.example", "https://b.example"];
  assert.equal(resolveShortLinkBaseUrl(baseUrls, "https://b.example", "https://a.example"), "https://b.example");
  assert.equal(resolveShortLinkBaseUrl(baseUrls, "https://removed.example", "https://b.example"), "https://b.example");
  assert.equal(resolveShortLinkBaseUrl(baseUrls, null, undefined), "https://a.example");
  assert.equal(resolveShortLinkBaseUrl([], "https://a.example"), null);
});

test("trade links use the trade default and view links the share default", () => {
  assert.equal(shortLinkDomainUseOf("trade"), "trade");
  assert.equal(shortLinkDomainUseOf("view"), "share");
});

test("a link shows its chosen domain, and the first one without a choice or saved default", () => {
  assert.equal(getShortLinkBaseUrl(), "https://links.example");
  assert.equal(shortLinkUrlFor("Ab12Cd34"), "https://links.example/Ab12Cd34");
  assert.equal(
    shortLinkUrlFor("Ab12Cd34", { use: "share", chosenBaseUrl: "https://trades.example" }),
    "https://trades.example/Ab12Cd34",
  );
  assert.equal(shortLinkBaseUrlFor({ use: "trade", chosenBaseUrl: null }), "https://links.example");
});

test("domains outside the list are never stored", () => {
  assert.equal(configuredShortLinkBaseUrl("https://trades.example"), "https://trades.example");
  assert.equal(configuredShortLinkBaseUrl("https://evil.example"), null);
  assert.equal(configuredShortLinkBaseUrl(undefined), null);
});

test("clients get no domain choice while the feature flag is off", () => {
  assert.equal(billingShortLinkDomains({ orgId: "org", isStaff: true }), null);
});

test("requests from older clients without a short domain are still valid", () => {
  const catalog = {
    name: "Shop",
    showsPrices: true,
    isPublic: true,
    collectionGuids: ["7f0c2c0e-0000-4000-8000-000000000001"],
    storageLocationGuids: [],
  };
  assert.equal(shopCatalogRequestSchema.safeParse(catalog).data?.shortDomain, undefined);
  assert.equal(adminAppSettingsSchema.shape.shortLinkDomains.safeParse(undefined).success, true);
});
