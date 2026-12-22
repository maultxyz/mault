import type { PublicCardBrowseScope } from "./interfaces/public-cards";
import type { MonitorLinkClaims } from "./interfaces/monitor-links";
import type { OrgProfileScopeSource } from "./interfaces/org-profiles";
import type { PublicTradeOfferLink } from "./interfaces/trade-offers";
import type {
  CardShareLinkClaims,
  ShopCatalogClaims,
  StorageShareLinkClaims,
} from "./interfaces/share-tokens";

export function collectionShareLinkScope(claims: MonitorLinkClaims): PublicCardBrowseScope {
  return {
    orgId: claims.orgId,
    collectionIds: [claims.collectionId],
    storageLocationIds: [],
    inventoryOnly: false,
    hidesCardsReservedByOpenPicks: claims.purpose === "trade",
    hidesCardsHeldByReservations: claims.purpose === "trade",
    hidesPrivateCards: claims.purpose === "trade",
    showsPrices: claims.showsPrices,
    showsScans: claims.showsScans,
    readsCacheKey: null,
    facetsCacheKey:
      claims.purpose === "trade"
        ? null
        : `collection:${claims.collectionId}|${claims.orgId}|${claims.showsPrices}|${claims.showsScans}`,
  };
}

export function storageShareLinkScope(claims: StorageShareLinkClaims): PublicCardBrowseScope {
  return {
    orgId: claims.orgId,
    collectionIds: [],
    storageLocationIds: [claims.locationId],
    inventoryOnly: false,
    hidesCardsReservedByOpenPicks: claims.purpose === "trade",
    hidesCardsHeldByReservations: claims.purpose === "trade",
    hidesPrivateCards: claims.purpose === "trade",
    showsPrices: claims.showsPrices,
    showsScans: claims.showsScans,
    readsCacheKey: null,
    facetsCacheKey:
      claims.purpose === "trade"
        ? null
        : `storage:${claims.locationId}|${claims.orgId}|${claims.showsPrices}|${claims.showsScans}`,
  };
}

export function cardShareLinkScope(claims: CardShareLinkClaims): PublicCardBrowseScope {
  return {
    orgId: claims.orgId,
    collectionIds: [claims.collectionId],
    storageLocationIds: [],
    collectionCardIds: [claims.collectionCardId],
    inventoryOnly: false,
    hidesCardsReservedByOpenPicks: false,
    hidesCardsHeldByReservations: false,
    hidesPrivateCards: false,
    showsPrices: claims.showsPrices,
    showsScans: true,
    readsCacheKey: null,
  };
}

export function shopCatalogScope(
  claims: Pick<
    ShopCatalogClaims,
    "orgId" | "catalogGuid" | "collectionIds" | "storageLocationIds" | "showsPrices" | "showsScans" | "hidesMarketplaceListedCards"
  >,
): PublicCardBrowseScope {
  return {
    orgId: claims.orgId,
    collectionIds: claims.collectionIds,
    storageLocationIds: claims.storageLocationIds,
    inventoryOnly: true,
    hidesCardsReservedByOpenPicks: true,
    hidesCardsHeldByReservations: false,
    hidesPrivateCards: true,
    hidesMarketplaceListedCards: claims.hidesMarketplaceListedCards,
    showsPrices: claims.showsPrices,
    showsScans: claims.showsScans,
    usesSellPrices: true,
    readsCacheKey: `${claims.catalogGuid}|${claims.orgId}|${claims.showsScans ? "scans" : "no-scans"}|${claims.hidesMarketplaceListedCards ? "unlisted" : "all"}`,
  };
}

export function shopCatalogTradeOfferLink(
  claims: ShopCatalogClaims,
  catalogTradeOffersEnabled: boolean,
): PublicTradeOfferLink {
  return {
    allowsTradeOffers: catalogTradeOffersEnabled && claims.acceptsTradeOffers && !claims.isKiosk,
    showsPrices: claims.showsPrices,
    requiresGuestContact: true,
    requiresGuestAccount: false,
    scope: {
      kind: "catalog",
      orgId: claims.orgId,
      catalogId: claims.catalogId,
      browseScope: shopCatalogScope(claims),
    },
  };
}

export function orgProfileScope(profile: OrgProfileScopeSource): PublicCardBrowseScope {
  return {
    orgId: profile.orgId,
    collectionIds: profile.collectionIds,
    storageLocationIds: [],
    collectionCardIds: profile.collectionCardIds,
    ordersByCollectionCardIds: true,
    inventoryOnly: false,
    hidesCardsReservedByOpenPicks: false,
    hidesCardsHeldByReservations: false,
    hidesPrivateCards: false,
    showsPrices: profile.showsPrices,
    showsScans: true,
    readsCacheKey: `${profile.handle}|${profile.orgId}`,
  };
}
