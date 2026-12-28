import assert from "node:assert/strict";
import { test } from "node:test";
import { shopCatalogRequestSchema } from "@magic-vault/shared";
import type { ShopCatalogClaims } from "../src/lib/interfaces/share-tokens";
import { shopCatalogTradeOfferLink } from "../src/lib/share-link-scopes";
import { tradeOfferScopeColumns, tradeOfferSourceName } from "../src/lib/trade-offer-scopes";

const catalogClaims: ShopCatalogClaims = {
  catalogGuid: "catalog-guid",
  catalogId: 12,
  orgId: "org-1",
  name: "Front counter",
  collectionIds: [3],
  storageLocationIds: [],
  showsPrices: true,
  showsScans: true,
  allowsReservations: true,
  reservationsRequireAccount: false,
  acceptsTradeOffers: true,
  isKiosk: false,
  reservationHoldDays: 3,
  reservationPolicy: "",
  hidesMarketplaceListedCards: false,
};

test("trade offer scopes store only their own source column", () => {
  assert.deepEqual(tradeOfferScopeColumns({ kind: "collection", orgId: "org-1", collectionId: 4 }), {
    collectionId: 4,
    storageLocationId: null,
    shopCatalogId: null,
  });
  assert.deepEqual(tradeOfferScopeColumns({ kind: "storage", orgId: "org-1", locationId: 5 }), {
    collectionId: null,
    storageLocationId: 5,
    shopCatalogId: null,
  });
  assert.deepEqual(
    tradeOfferScopeColumns(shopCatalogTradeOfferLink(catalogClaims, true).scope),
    { collectionId: null, storageLocationId: null, shopCatalogId: 12 },
  );
});

test("catalog offers take their source name from the catalog", () => {
  const names = { collectionName: null, locationName: null, catalogName: "Front counter" };
  assert.equal(tradeOfferSourceName("catalog", names), "Front counter");
  assert.equal(tradeOfferSourceName("collection", { ...names, collectionName: "Binder" }), "Binder");
  assert.equal(tradeOfferSourceName("storage", { ...names, locationName: "Box 1" }), "Box 1");
  assert.equal(tradeOfferSourceName("inPerson", names), null);
});

test("catalogs take trade offers only with the flag on, the switch on and no kiosk", () => {
  assert.equal(shopCatalogTradeOfferLink(catalogClaims, true).allowsTradeOffers, true);
  assert.equal(shopCatalogTradeOfferLink(catalogClaims, false).allowsTradeOffers, false);
  assert.equal(
    shopCatalogTradeOfferLink({ ...catalogClaims, acceptsTradeOffers: false }, true).allowsTradeOffers,
    false,
  );
  assert.equal(
    shopCatalogTradeOfferLink({ ...catalogClaims, isKiosk: true }, true).allowsTradeOffers,
    false,
  );
});

test("catalog trade offers browse the catalog's own scope", () => {
  const link = shopCatalogTradeOfferLink(
    { ...catalogClaims, reservationsRequireAccount: true },
    true,
  );
  assert.equal(link.requiresGuestAccount, false);
  assert.equal(link.requiresGuestContact, true);
  assert.equal(link.scope.kind, "catalog");
  if (link.scope.kind !== "catalog") return;
  assert.deepEqual(link.scope.browseScope.collectionIds, [3]);
  assert.equal(link.scope.browseScope.inventoryOnly, true);
});

test("store app catalog saves may omit acceptsTradeOffers", () => {
  const storeAppRequest = {
    name: "Front counter",
    showsPrices: true,
    isPublic: false,
    collectionGuids: ["collection-guid"],
    storageLocationGuids: [],
  };
  const parsed = shopCatalogRequestSchema.safeParse(storeAppRequest);
  assert.equal(parsed.success, true);
  assert.equal(parsed.data?.acceptsTradeOffers, undefined);
  assert.equal(
    shopCatalogRequestSchema.safeParse({ ...storeAppRequest, acceptsTradeOffers: true }).success,
    true,
  );
});
