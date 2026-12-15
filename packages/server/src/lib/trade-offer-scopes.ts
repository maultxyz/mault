import type { TradeOfferScope, TradeOfferScopeColumns } from "./interfaces/trade-offers";

export function tradeOfferScopeColumns(scope: TradeOfferScope): TradeOfferScopeColumns {
  switch (scope.kind) {
    case "collection":
      return { collectionId: scope.collectionId, storageLocationId: null, shopCatalogId: null };
    case "storage":
      return { collectionId: null, storageLocationId: scope.locationId, shopCatalogId: null };
    case "catalog":
      return { collectionId: null, storageLocationId: null, shopCatalogId: scope.catalogId };
  }
}

export function tradeOfferSourceName(
  linkKind: string,
  names: { collectionName: string | null; locationName: string | null; catalogName: string | null },
): string | null {
  if (linkKind === "catalog") return names.catalogName;
  return names.collectionName ?? names.locationName ?? null;
}
