import type {
  ConditionScale,
  PublicCardFacetCount,
  PublicCardFacets,
  PublicCardFilters,
  PublicCardSort,
} from "@magic-vault/shared";
import type { Context } from "hono";
import type { AppEnv } from "../../middleware/auth";
import type { TtlCache } from "./public-api";

export interface PublicCardBrowseScope {
  orgId: string;
  collectionIds: number[];
  storageLocationIds: number[];
  collectionCardIds?: number[];
  ordersByCollectionCardIds?: boolean;
  inventoryOnly: boolean;
  hidesCardsReservedByOpenPicks: boolean;
  hidesCardsHeldByReservations: boolean;
  hidesPrivateCards: boolean;
  hidesMarketplaceListedCards?: boolean;
  showsPrices: boolean;
  showsScans: boolean;
  usesSellPrices?: boolean;
  readsCacheKey: string | null;
  facetsCacheKey?: string | null;
}

export interface PublicCardBrowseRouteOptions {
  resolveScope: (c: Context<AppEnv>) => Promise<PublicCardBrowseScope | null>;
  infoExtras?: (c: Context<AppEnv>, orgId: string) => Promise<Record<string, unknown>>;
  readsCache: TtlCache<unknown> | null;
  isEdgeCacheable?: (c: Context<AppEnv>) => boolean;
}

export interface PublicCardsRequest {
  search: string;
  sort: PublicCardSort;
  gameKey: string | null;
  filters: PublicCardFilters;
  conditionScale: ConditionScale;
  pageSize: number;
  requestedPage: number;
}

export interface PublicCardImageRow {
  id: number;
  captured_image_key: string | null;
  captured_image_data_url: string | null;
  captured_back_image_key: string | null;
  captured_back_image_data_url: string | null;
}

export interface PublicCardFacetBreakdownRow {
  condition: string;
  language: string;
  is_foil: boolean;
  count: number | string;
}

export interface NarrowedPublicCardFacetsRow
  extends Pick<PublicCardFacets, "sets" | "rarities" | "colors" | "conditions" | "languages"> {
  foil_types: PublicCardFacetCount[];
  foil_count: number;
  non_foil_count: number;
}

export type PublicCardFilterDimension =
  | "sets"
  | "rarities"
  | "colors"
  | "foilTypes"
  | "conditions"
  | "languages"
  | "finish"
  | "price";

export interface PublicCardFacetBreakdown {
  conditions: PublicCardFacetCount[];
  languages: PublicCardFacetCount[];
  foilCount: number;
  nonFoilCount: number;
}
