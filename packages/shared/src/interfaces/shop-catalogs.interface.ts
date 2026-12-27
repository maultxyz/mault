import type { SHOP_LOGO_THEMES } from "../constants/shop-catalogs.constant";
import type { PublicCardBrowseInfo } from "./public-cards.interface";

export interface ShopCatalogSource {
  guid: string;
  name: string;
}

export interface ShopCatalog {
  guid: string;
  name: string;
  showsPrices: boolean;
  showsScans: boolean;
  isPublic: boolean;
  allowsReservations?: boolean;
  reservationsRequireAccount?: boolean;
  acceptsTradeOffers?: boolean;
  isKiosk?: boolean;
  reservationHoldDays?: number;
  reservationPolicy?: string;
  collections: ShopCatalogSource[];
  storageLocations: ShopCatalogSource[];
  linkToken: string | null;
  shortCode: string;
  shortUrl?: string | null;
  shortDomain?: string | null;
  createdAt: string;
}

export interface ShopCatalogInput {
  name: string;
  showsPrices: boolean;
  showsScans?: boolean;
  isPublic: boolean;
  allowsReservations?: boolean;
  reservationsRequireAccount?: boolean;
  acceptsTradeOffers?: boolean;
  isKiosk?: boolean;
  reservationHoldDays?: number;
  reservationPolicy?: string;
  shortDomain?: string | null;
  collectionGuids: string[];
  storageLocationGuids: string[];
}

export interface ShopCatalogInfo extends PublicCardBrowseInfo {
  catalogGuid: string;
  name: string;
  allowsReservations?: boolean;
  reservationsRequireAccount?: boolean;
  acceptsTradeOffers?: boolean;
  isKiosk?: boolean;
  reservationHoldDays?: number;
  reservationPolicy?: string;
}

export interface ShopPhoto {
  url: string | null;
}

export type ShopLogoTheme = (typeof SHOP_LOGO_THEMES)[number];

export interface ShopLogos {
  lightUrl: string | null;
  darkUrl: string | null;
}
