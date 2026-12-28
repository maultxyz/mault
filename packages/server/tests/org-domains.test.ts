import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isOrgStorefrontHostname,
  isValidCustomDomainHostname,
  normalizeHostname,
  orgCustomDomainFormSchema,
  numberedOrgSubdomain,
  orgSubdomainFromName,
  orgSubdomainFormSchema,
  orgSubdomainHostname,
  orgSubdomainLabel,
} from "@magic-vault/shared";
import {
  customDomainProviderState,
  isCustomDomainAllowed,
  isOrgSubdomainHostname,
  orgPublicLinkUrl,
  orgProfilesOrigin,
  orgPublicSiteHostname,
  orgShopCatalogPublicPath,
  orgShopCatalogPublicUrl,
  orgSubdomainHostnameOf,
  orgSubdomainOrigin,
  toOrgCustomDomain,
} from "../src/lib/org-domains";
import { orgProfileShortTarget } from "../src/lib/org-profiles";
import { renderSharePreviewHtml, unavailableSharePreview } from "../src/lib/share-preview-html";

const ROOT = "mault.xyz";

test("normalizeHostname strips scheme, path, port, case and trailing dots", () => {
  assert.equal(normalizeHostname("  HTTPS://Shop.Example.com:8443/cards?x=1 "), "shop.example.com");
  assert.equal(normalizeHostname("shop.example.com."), "shop.example.com");
  assert.equal(normalizeHostname(""), "");
});

test("isValidCustomDomainHostname accepts real hostnames only", () => {
  assert.equal(isValidCustomDomainHostname("shop.example.com"), true);
  assert.equal(isValidCustomDomainHostname("example.co.uk"), true);
  assert.equal(isValidCustomDomainHostname("xn--bcher-kva.example"), true);
  assert.equal(isValidCustomDomainHostname("localhost"), false);
  assert.equal(isValidCustomDomainHostname("-shop.example.com"), false);
  assert.equal(isValidCustomDomainHostname("shop_cards.example.com"), false);
  assert.equal(isValidCustomDomainHostname("192.168.1.10"), false);
});

test("orgCustomDomainFormSchema normalizes before validating", () => {
  const parsed = orgCustomDomainFormSchema.safeParse({ hostname: "https://Shop.Example.com/" });
  assert.equal(parsed.success && parsed.data.hostname, "shop.example.com");
  assert.equal(orgCustomDomainFormSchema.safeParse({ hostname: "   " }).success, false);
  assert.equal(orgCustomDomainFormSchema.safeParse({ hostname: "not a domain" }).success, false);
});

test("orgSubdomainLabel reads one valid, unreserved label under the root", () => {
  assert.equal(orgSubdomainLabel("demo.mault.xyz", ROOT), "demo");
  assert.equal(orgSubdomainLabel("sample-card-store.mault.xyz", ROOT), "sample-card-store");
  assert.equal(orgSubdomainLabel("www.mault.xyz", ROOT), null);
  assert.equal(orgSubdomainLabel("domains.mault.xyz", ROOT), null);
  assert.equal(orgSubdomainLabel("shop.demo.mault.xyz", ROOT), null);
  assert.equal(orgSubdomainLabel("mault.xyz", ROOT), null);
  assert.equal(orgSubdomainLabel("ab.mault.xyz", ROOT), null);
  assert.equal(orgSubdomainLabel("demo.notmault.xyz", ROOT), null);
  assert.equal(orgSubdomainHostname("demo", ROOT), "demo.mault.xyz");
  assert.equal(orgSubdomainHostname("www", ROOT), null);
});

test("subdomains start from the organization name with spaces turned into dashes", () => {
  assert.equal(orgSubdomainFromName("Sample Card Store"), "sample-card-store");
  assert.equal(orgSubdomainFromName("  Café & Cards!! "), "cafe-cards");
  assert.equal(orgSubdomainFromName("---"), "");
  assert.equal(numberedOrgSubdomain("demo", 1), "demo");
  assert.equal(numberedOrgSubdomain("demo", 2), "demo-2");
  assert.equal(numberedOrgSubdomain("a".repeat(63), 12).length, 63);
  const parsed = orgSubdomainFormSchema.safeParse({ subdomain: " My-Shop " });
  assert.equal(parsed.success && parsed.data.subdomain, "my-shop");
  assert.equal(orgSubdomainFormSchema.safeParse({ subdomain: "my shop" }).success, false);
  assert.equal(orgSubdomainFormSchema.safeParse({ subdomain: "-shop" }).success, false);
  assert.equal(orgSubdomainFormSchema.safeParse({ subdomain: "www" }).success, false);
});

test("isOrgStorefrontHostname treats the app host, www, localhost and IPs as the app", () => {
  assert.equal(isOrgStorefrontHostname("mault.xyz", ROOT, ROOT), false);
  assert.equal(isOrgStorefrontHostname("www.mault.xyz", ROOT, ROOT), false);
  assert.equal(isOrgStorefrontHostname("localhost", ROOT, ROOT), false);
  assert.equal(isOrgStorefrontHostname("10.0.0.5", ROOT, ROOT), false);
  assert.equal(isOrgStorefrontHostname("demo.mault.xyz", ROOT, ROOT), true);
  assert.equal(isOrgStorefrontHostname("shop.example.com", ROOT, ROOT), true);
});

test("a separate storefront root keeps the app host and its subdomains as the app", () => {
  const storefrontRoot = "maultsorter.com";
  assert.equal(isOrgStorefrontHostname("mault.xyz", storefrontRoot, ROOT), false);
  assert.equal(isOrgStorefrontHostname("dev.mault.xyz", storefrontRoot, ROOT), false);
  assert.equal(isOrgStorefrontHostname("maultsorter.com", storefrontRoot, ROOT), false);
  assert.equal(isOrgStorefrontHostname("www.maultsorter.com", storefrontRoot, ROOT), false);
  assert.equal(isOrgStorefrontHostname("demo.maultsorter.com", storefrontRoot, ROOT), true);
  assert.equal(isOrgStorefrontHostname("shop.example.com", storefrontRoot, ROOT), true);
});

test("custom domains may not sit under the root", () => {
  process.env.ORG_DOMAINS_ROOT_HOSTNAME = ROOT;
  assert.equal(isCustomDomainAllowed("shop.example.com"), true);
  assert.equal(isCustomDomainAllowed("demo.mault.xyz"), false);
  assert.equal(isCustomDomainAllowed("mault.xyz"), false);
  process.env.ORG_DOMAINS_ROOT_HOSTNAME = "maultsorter.com";
  process.env.WEB_URL = "https://mault.xyz";
  assert.equal(isCustomDomainAllowed("dev.mault.xyz"), false);
  assert.equal(isCustomDomainAllowed("demo.maultsorter.com"), false);
  assert.equal(isCustomDomainAllowed("shop.example.com"), true);
  process.env.ORG_DOMAINS_ROOT_HOSTNAME = ROOT;
  delete process.env.WEB_URL;
});

test("an organization's custom domain is a CNAME to its own subdomain", () => {
  process.env.ORG_DOMAINS_ROOT_HOSTNAME = ROOT;
  assert.equal(orgSubdomainHostnameOf({ subdomain: "demo" }), "demo.mault.xyz");
  assert.equal(orgSubdomainHostnameOf({ subdomain: "www" }), null);
  assert.equal(orgSubdomainHostnameOf({ subdomain: null }), null);
  assert.equal(orgSubdomainHostnameOf(null), null);
});

test("an organization's subdomain keeps the app's scheme and port on a local root", () => {
  process.env.ORG_DOMAINS_ROOT_HOSTNAME = "localhost";
  process.env.WEB_URL = "http://localhost:5173";
  assert.equal(orgSubdomainOrigin("demo.localhost"), "http://demo.localhost:5173");
  process.env.ORG_DOMAINS_ROOT_HOSTNAME = ROOT;
  process.env.WEB_URL = "https://mault.xyz";
  assert.equal(orgSubdomainOrigin("demo.mault.xyz"), "https://demo.mault.xyz");
  delete process.env.WEB_URL;
});

test("public links use the shortener when it is on, else the organization's domain", () => {
  const path = "/watch/7f0c2c0e-0000-4000-8000-000000000001?token=abc";
  delete process.env.SHORT_LINK_BASE_URL;
  assert.equal(orgPublicLinkUrl(null, "Ab12Cd34", path), null);
  assert.equal(orgPublicLinkUrl("https://demo.mault.xyz", "Ab12Cd34", path), `https://demo.mault.xyz${path}`);
  process.env.SHORT_LINK_BASE_URL = "https://mlt.example";
  assert.equal(orgPublicLinkUrl(null, "Ab12Cd34", path), "https://mlt.example/Ab12Cd34");
  assert.equal(orgPublicLinkUrl("https://demo.mault.xyz", "Ab12Cd34", path), "https://mlt.example/Ab12Cd34");
  delete process.env.SHORT_LINK_BASE_URL;
});

test("public links prefer the oldest connected custom domain over the subdomain", () => {
  const domains = [
    { hostname: "pending.example.com", status: "pending" as const },
    { hostname: "shop.example.com", status: "active" as const },
    { hostname: "later.example.com", status: "active" as const },
  ];
  assert.equal(orgPublicSiteHostname("demo.mault.xyz", domains, true), "shop.example.com");
  assert.equal(orgPublicSiteHostname("demo.mault.xyz", domains, false), "demo.mault.xyz");
  assert.equal(orgPublicSiteHostname("demo.mault.xyz", domains.slice(0, 1), true), "demo.mault.xyz");
});

test("the catalog chosen for the domain opens at the domain root", () => {
  delete process.env.SHORT_LINK_BASE_URL;
  const site = { origin: "https://demo.mault.xyz", shopCatalogId: 7 };
  const path = "/shop/7f0c2c0e-0000-4000-8000-000000000001";
  assert.equal(orgShopCatalogPublicUrl(site, 7, "Ab12Cd34", path), "https://demo.mault.xyz");
  assert.equal(orgShopCatalogPublicPath(site, 7, path), "/");
  assert.equal(orgShopCatalogPublicUrl(site, 8, "Ab12Cd34", path), `https://demo.mault.xyz${path}`);
  assert.equal(orgShopCatalogPublicPath(site, 8, path), path);
  assert.equal(orgShopCatalogPublicUrl(null, 7, "Ab12Cd34", path), null);
  process.env.SHORT_LINK_BASE_URL = "https://mlt.example";
  assert.equal(orgShopCatalogPublicUrl(site, 7, "Ab12Cd34", path), "https://mlt.example/Ab12Cd34");
  delete process.env.SHORT_LINK_BASE_URL;
});

test("profile visits leave subdomains but stay on custom domains", () => {
  process.env.WEB_URL = "https://mault.xyz";
  process.env.ORG_DOMAINS_ROOT_HOSTNAME = ROOT;
  assert.equal(isOrgSubdomainHostname("demo.mault.xyz"), true);
  assert.equal(isOrgSubdomainHostname("mault.xyz"), false);
  assert.equal(isOrgSubdomainHostname("shop.example.com"), false);
  assert.deepEqual(orgProfileShortTarget("demo"), { code: "demo", targetPath: "/@demo", targetOrigin: null, expiresAt: null });
  delete process.env.WEB_URL;
});

test("profiles live on the storefront root when it isn't the app's own host", () => {
  process.env.WEB_URL = "https://mault.xyz";
  process.env.ORG_DOMAINS_ROOT_HOSTNAME = "maultsorter.com";
  assert.equal(orgProfilesOrigin(), "https://maultsorter.com");
  assert.equal(orgProfileShortTarget("demo").targetOrigin, "https://maultsorter.com");
  process.env.ORG_DOMAINS_ROOT_HOSTNAME = ROOT;
  assert.equal(orgProfilesOrigin(), null);
  delete process.env.WEB_URL;
});

test("customDomainProviderState maps Cloudflare states and keeps verification records", () => {
  const pending = customDomainProviderState({
    id: "cf-1",
    hostname: "shop.example.com",
    status: "pending",
    ssl: { status: "pending_validation" },
    ownership_verification: { type: "txt", name: "_cf-custom-hostname.shop.example.com", value: "abc" },
  });
  assert.equal(pending.status, "pending");
  assert.deepEqual(pending.verificationRecords, [
    { type: "TXT", name: "_cf-custom-hostname.shop.example.com", value: "abc" },
  ]);

  const active = customDomainProviderState({
    id: "cf-1",
    hostname: "shop.example.com",
    status: "active",
    ssl: { status: "active" },
    ownership_verification: { type: "txt", name: "_cf-custom-hostname.shop.example.com", value: "abc" },
  });
  assert.equal(active.status, "active");
  assert.deepEqual(active.verificationRecords, []);

  const timedOut = customDomainProviderState({
    id: "cf-1",
    hostname: "shop.example.com",
    status: "pending",
    ssl: { status: "validation_timed_out" },
  });
  assert.equal(timedOut.status, "failed");
  assert.equal(customDomainProviderState(null).status, "failed");
});

test("root domains use @ as the CNAME name and point at the org's subdomain", () => {
  const row = {
    id: 1,
    guid: "7f0c2c0e-0000-4000-8000-000000000001",
    orgId: "org",
    hostname: "samplecardstore.com",
    providerId: "cf-1",
    status: "pending" as const,
    verificationRecords: [],
    checkedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const root = toOrgCustomDomain(row, "samplecardstore.mault.xyz");
  assert.equal(root.isRootDomain, true);
  assert.deepEqual(root.dnsRecords, [{ type: "CNAME", name: "@", value: "samplecardstore.mault.xyz" }]);
  const www = toOrgCustomDomain({ ...row, hostname: "www.samplecardstore.com" }, "samplecardstore.mault.xyz");
  assert.equal(www.isRootDomain, false);
  assert.equal(www.dnsRecords[0].name, "www.samplecardstore.com");
});

test("renderSharePreviewHtml uses the storefront page url when given", () => {
  const preview = { ...unavailableSharePreview("/@demo"), isIndexable: true };
  const html = renderSharePreviewHtml(
    preview,
    "https://mault.xyz",
    "https://mault.xyz/api/public",
    "https://shop.example.com/",
  );
  assert.match(html, /<link rel="canonical" href="https:\/\/shop\.example\.com\/" \/>/);
  assert.match(html, /property="og:url" content="https:\/\/shop\.example\.com\/"/);
});
