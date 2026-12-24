import assert from "node:assert/strict";
import * as jose from "jose";
import { test } from "node:test";
import {
  MONITOR_LINK_ISSUER,
  SHOP_CATALOG_ISSUER,
  STORAGE_SHARE_LINK_ISSUER,
} from "../src/lib/constants/auth";
import { scansForShareLink, statsForShareLink, withoutPrices, withoutScans } from "../src/lib/share-link-pricing";
import {
  signRevocableShareToken,
  signShareToken,
  verifyRevocableShareToken,
  verifyShareToken,
} from "../src/lib/share-tokens";

process.env.MONITOR_LINK_SECRET = "test-share-token-secret";

test("a storage share token verifies with its own issuer", async () => {
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60_000);
  const token = await signShareToken({
    issuer: STORAGE_SHARE_LINK_ISSUER,
    subjectGuid: "location-guid",
    orgId: "org-1",
    version: 3,
    linkGuid: "link-guid",
    issuedAt: new Date(),
    expiresAt,
    showsPrices: false,
    showsScans: true,
    purpose: "trade",
  });
  const verified = await verifyShareToken(STORAGE_SHARE_LINK_ISSUER, token);
  assert.equal(verified?.subjectGuid, "location-guid");
  assert.equal(verified?.orgId, "org-1");
  assert.equal(verified?.version, 3);
  assert.equal(verified?.showsPrices, false);
  assert.equal(verified?.purpose, "trade");
  assert.equal(verified?.expiresAt.getTime(), Math.floor(expiresAt.getTime() / 1000) * 1000);
});

test("a collection monitor token is rejected as a storage share token and the reverse", async () => {
  const monitor = await signShareToken({
    issuer: MONITOR_LINK_ISSUER,
    subjectGuid: "collection-guid",
    orgId: "org-1",
    version: 0,
    linkGuid: "link-guid",
    issuedAt: new Date(),
    expiresAt: new Date(Date.now() + 24 * 60 * 60_000),
    showsPrices: true,
    showsScans: true,
    purpose: "view",
  });
  const storage = await signShareToken({
    issuer: STORAGE_SHARE_LINK_ISSUER,
    subjectGuid: "location-guid",
    orgId: "org-1",
    version: 0,
    linkGuid: "link-guid",
    issuedAt: new Date(),
    expiresAt: new Date(Date.now() + 24 * 60 * 60_000),
    showsPrices: true,
    showsScans: true,
    purpose: "view",
  });
  assert.equal(await verifyShareToken(STORAGE_SHARE_LINK_ISSUER, monitor), null);
  assert.equal(await verifyShareToken(MONITOR_LINK_ISSUER, storage), null);
});

test("a tampered token is rejected", async () => {
  const token = await signShareToken({
    issuer: STORAGE_SHARE_LINK_ISSUER,
    subjectGuid: "location-guid",
    orgId: "org-1",
    version: 0,
    linkGuid: "link-guid",
    issuedAt: new Date(),
    expiresAt: new Date(Date.now() + 24 * 60 * 60_000),
    showsPrices: true,
    showsScans: true,
    purpose: "view",
  });
  const tampered = `${token.slice(0, -2)}${token.endsWith("AA") ? "BB" : "AA"}`;
  assert.equal(await verifyShareToken(STORAGE_SHARE_LINK_ISSUER, tampered), null);
});

test("links created before price visibility existed keep showing prices", async () => {
  const token = await new jose.SignJWT({ org: "org-1", ver: 0 })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(MONITOR_LINK_ISSUER)
    .setSubject("collection-guid")
    .setIssuedAt()
    .setExpirationTime("1d")
    .sign(new TextEncoder().encode(process.env.MONITOR_LINK_SECRET));
  const verified = await verifyShareToken(MONITOR_LINK_ISSUER, token);
  assert.equal(verified?.showsPrices, true);
  assert.equal(verified?.purpose, "view");
});

test("an old link that allowed holds opens as a monitor link", async () => {
  const token = await new jose.SignJWT({ org: "org-1", ver: 0, holds: 60 })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(STORAGE_SHARE_LINK_ISSUER)
    .setSubject("location-guid")
    .setIssuedAt()
    .setExpirationTime("1d")
    .sign(new TextEncoder().encode(process.env.MONITOR_LINK_SECRET));
  const verified = await verifyShareToken(STORAGE_SHARE_LINK_ISSUER, token);
  assert.equal(verified?.purpose, "view");
});

test("hiding prices strips every price field from nested cards and zeroes stats", () => {
  const payload = {
    feed: [
      {
        scanId: "scan-1",
        acquisitionCost: 4,
        card: {
          name: "Black Lotus",
          price: 10,
          priceFoil: 20,
          priceEur: 9,
          priceByCondition: { NM: 10 },
          finishPrices: { "Reverse Holo": { price: 3 } },
          pricesAtScan: { price: 8 },
          foilOnlyFoilType: "Etched",
          purchaseLinks: { tcgplayer: "https://example.com" },
        },
      },
    ],
    stats: {
      totalCount: 2,
      priceableCount: 2,
      totalValue: 30,
      mostValuable: { name: "Black Lotus", price: 20 },
      sets: [{ code: "LEA", name: "Alpha", count: 2, value: 30 }],
    },
  };
  const stripped = withoutPrices(payload);
  assert.deepEqual(stripped.feed[0], {
    scanId: "scan-1",
    card: {
      name: "Black Lotus",
      foilOnlyFoilType: "Etched",
      purchaseLinks: { tcgplayer: "https://example.com" },
    },
  });
  assert.deepEqual(stripped.stats, {
    totalCount: 2,
    priceableCount: 0,
    totalValue: 0,
    mostValuable: null,
    sets: [{ code: "LEA", name: "Alpha", count: 2, value: 0 }],
  });
});

test("a shop catalog token never expires and verifies only with its own issuer", async () => {
  const token = await signRevocableShareToken({
    issuer: SHOP_CATALOG_ISSUER,
    subjectGuid: "catalog-guid",
    orgId: "org-1",
    version: 2,
  });
  const payload = jose.decodeJwt(token);
  assert.equal(payload.exp, undefined);
  assert.deepEqual(await verifyRevocableShareToken(SHOP_CATALOG_ISSUER, token), {
    subjectGuid: "catalog-guid",
    orgId: "org-1",
    version: 2,
  });
  assert.equal(await verifyShareToken(STORAGE_SHARE_LINK_ISSUER, token), null);
  assert.equal(await verifyShareToken(MONITOR_LINK_ISSUER, token), null);
});

test("a storage share token is rejected as a shop catalog token", async () => {
  const token = await signShareToken({
    issuer: STORAGE_SHARE_LINK_ISSUER,
    subjectGuid: "location-guid",
    orgId: "org-1",
    version: 0,
    linkGuid: "link-guid",
    issuedAt: new Date(),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60_000),
    showsPrices: true,
    showsScans: true,
    purpose: "view",
  });
  assert.equal(await verifyRevocableShareToken(SHOP_CATALOG_ISSUER, token), null);
});

test("a share token carries its link id and signs the same token again from the same row", async () => {
  const input = {
    issuer: MONITOR_LINK_ISSUER,
    linkGuid: "5d0c6c1e-8a59-4ad4-9d5b-0f4b8d6a7f10",
    subjectGuid: "collection-guid",
    orgId: "org-1",
    version: 1,
    issuedAt: new Date("2026-11-01T10:00:00Z"),
    expiresAt: new Date(Date.now() + 24 * 60 * 60_000),
    showsPrices: true,
    showsScans: true,
    purpose: "view" as const,
  };
  const token = await signShareToken(input);
  assert.equal(await signShareToken({ ...input }), token);
  const verified = await verifyShareToken(MONITOR_LINK_ISSUER, token);
  assert.equal(verified?.linkGuid, input.linkGuid);
  assert.equal(verified?.issuedAt.getTime(), input.issuedAt.getTime());
});

test("links created before individual revocation have no link id", async () => {
  const token = await new jose.SignJWT({ org: "org-1", ver: 0 })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(MONITOR_LINK_ISSUER)
    .setSubject("collection-guid")
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode(process.env.MONITOR_LINK_SECRET));
  const verified = await verifyShareToken(MONITOR_LINK_ISSUER, token);
  assert.equal(verified?.linkGuid, null);
});

test("a trade token without the contact claim requires guest contact, and one signed optional does not", async () => {
  const base = {
    issuer: MONITOR_LINK_ISSUER,
    subjectGuid: "collection-guid",
    orgId: "org-1",
    version: 0,
    linkGuid: "link-guid",
    issuedAt: new Date(),
    expiresAt: new Date(Date.now() + 60 * 60_000),
    showsPrices: true,
    showsScans: true,
    purpose: "trade" as const,
  };
  const required = await verifyShareToken(MONITOR_LINK_ISSUER, await signShareToken(base));
  assert.equal(required?.requiresGuestContact, true);
  const optional = await verifyShareToken(
    MONITOR_LINK_ISSUER,
    await signShareToken({ ...base, requiresGuestContact: false }),
  );
  assert.equal(optional?.requiresGuestContact, false);
});

test("a trade token without the account claim lets guests send, and one signed with it requires an account", async () => {
  const base = {
    issuer: MONITOR_LINK_ISSUER,
    subjectGuid: "collection-guid",
    orgId: "org-1",
    version: 0,
    linkGuid: "link-guid",
    issuedAt: new Date(),
    expiresAt: new Date(Date.now() + 60 * 60_000),
    showsPrices: true,
    showsScans: true,
    purpose: "trade" as const,
  };
  const open = await verifyShareToken(MONITOR_LINK_ISSUER, await signShareToken(base));
  assert.equal(open?.requiresGuestAccount, false);
  const accountOnly = await verifyShareToken(
    MONITOR_LINK_ISSUER,
    await signShareToken({ ...base, requiresGuestAccount: true }),
  );
  assert.equal(accountOnly?.requiresGuestAccount, true);
});

test("a share token hides scanned photos only when signed without them", async () => {
  const sign = (showsScans: boolean) =>
    signShareToken({
      issuer: MONITOR_LINK_ISSUER,
      subjectGuid: "collection-guid",
      orgId: "org-1",
      version: 0,
      linkGuid: "link-guid",
      issuedAt: new Date(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60_000),
      showsPrices: true,
      showsScans,
      purpose: "trade",
    });
  const hidden = await sign(false);
  assert.equal(jose.decodeJwt(hidden).scans, false);
  assert.equal((await verifyShareToken(MONITOR_LINK_ISSUER, hidden))?.showsScans, false);
  const shown = await sign(true);
  assert.equal("scans" in jose.decodeJwt(shown), false);
  assert.equal((await verifyShareToken(MONITOR_LINK_ISSUER, shown))?.showsScans, true);
});

test("a share token hides stats only when signed without them", async () => {
  const sign = (showsStats?: boolean) =>
    signShareToken({
      issuer: MONITOR_LINK_ISSUER,
      subjectGuid: "collection-guid",
      orgId: "org-1",
      version: 0,
      linkGuid: "link-guid",
      issuedAt: new Date(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60_000),
      showsPrices: true,
      showsScans: true,
      showsStats,
      purpose: "view",
    });
  const hidden = await verifyShareToken(MONITOR_LINK_ISSUER, await sign(false));
  assert.equal(hidden?.showsStats, false);
  assert.equal(hidden?.showsPrices, true);
  for (const showsStats of [true, undefined]) {
    const token = await sign(showsStats);
    assert.equal("stats" in jose.decodeJwt(token), false);
    assert.equal((await verifyShareToken(MONITOR_LINK_ISSUER, token))?.showsStats, true);
  }
});

test("hiding stats keeps only the card count", () => {
  const stats = {
    totalCount: 12,
    uniqueCount: 9,
    totalValue: 340,
    priceableCount: 11,
    mostValuable: { name: "Black Lotus", price: 300 },
    sets: [{ code: "lea", name: "Alpha", count: 12, value: 340 }],
    rarities: [{ key: "rare", count: 12 }],
    colors: [{ key: "C", count: 12 }],
    foilTypes: [{ key: "foil", count: 1 }],
    foilCount: 1,
  };
  const summary = { all: stats, filtered: stats };
  const onlyCount = {
    totalCount: 12,
    uniqueCount: 0,
    totalValue: 0,
    priceableCount: 0,
    mostValuable: null,
    sets: [],
    rarities: [],
    colors: [],
    foilTypes: [],
  };
  assert.deepEqual(statsForShareLink(summary, false), { all: onlyCount, filtered: onlyCount });
  assert.equal(statsForShareLink(summary, true), summary);
});

test("hiding scans strips every scanned photo field and keeps the card", () => {
  const detail = {
    scanId: "scan-1",
    card: { name: "Lightning Bolt", image: "https://cards.example/bolt.jpg" },
    scanImageUrl: "https://scans.example/front.jpg",
    backScanImageUrl: "https://scans.example/back.jpg",
    cards: [{ scanId: "scan-2", capturedImageUrl: "a", capturedBackImageUrl: "b", imageDataUrl: "c" }],
  };
  assert.deepEqual(withoutScans(detail), {
    scanId: "scan-1",
    card: { name: "Lightning Bolt", image: "https://cards.example/bolt.jpg" },
    cards: [{ scanId: "scan-2" }],
  });
  assert.equal(scansForShareLink(detail, true), detail);
});
