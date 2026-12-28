import type { ShopCatalogSource, ShopLogoTheme } from "@magic-vault/shared";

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
  includesReservationPolicy: boolean;
}

export interface StoredShopLogo {
  key: string | null;
  dataUrl: string | null;
}

export type StoredShopLogos = Record<ShopLogoTheme, StoredShopLogo>;

export interface StoredShopPhotoRow {
  shopPhotoKey: string | null;
  shopPhotoDataUrl: string | null;
}
