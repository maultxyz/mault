import type { ShopCatalogSource } from "@magic-vault/shared";

export interface ShopCatalogSourceRow extends ShopCatalogSource {
  id: number;
}

export interface ShopCatalogSourceRows {
  collections: ShopCatalogSourceRow[];
  storageLocations: ShopCatalogSourceRow[];
}

export interface ShopCatalogFeatureSwitches {
  includesKiosk: boolean;
  includesTradeOffers: boolean;
  includesShortDomain: boolean;
}

export interface StoredShopPhotoRow {
  shopPhotoKey: string | null;
  shopPhotoDataUrl: string | null;
}
