import type { ShopCatalog } from "@magic-vault/shared";

export function shopCatalogSourceSummary(catalog: ShopCatalog): string {
  return [...catalog.collections, ...catalog.storageLocations].map((source) => source.name).join(", ");
}
