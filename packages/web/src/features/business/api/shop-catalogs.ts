import { apiDelete, apiGet, apiPost, apiPostForm, apiPut } from "@/lib/api/client";
import { fetchPublicCards, publicCardsKeys } from "@/features/public-cards/api/public-cards";
import { PUBLIC_CARDS_SOURCE_PATHS } from "@/lib/constants/public-cards";
import type { PublicCardsSource } from "@/lib/interfaces/public-cards";
import {
  SHOP_CATALOG_GUID_PARAM,
  SHOP_LOGO_UPLOAD_FIELD,
  SHOP_PHOTO_UPLOAD_FIELD,
  buildShopCatalogLinkUrl,
  type Result,
  type ShopCatalog,
  type ShopCatalogInfo,
  type ShopCatalogInput,
  type ShopLogos,
  type ShopLogoTheme,
  type ShopPhoto,
} from "@magic-vault/shared";
import { queryOptions } from "@tanstack/react-query";

export const shopCatalogKeys = {
  list: (orgId: string | undefined) => ["shop-catalogs", orgId] as const,
  logos: (orgId: string | undefined) => ["shop-logos", orgId] as const,
  photo: (orgId: string | undefined) => ["shop-photo", orgId] as const,
};

export const shopCatalogsQueryOptions = (orgId: string | undefined) =>
  queryOptions({
    queryKey: shopCatalogKeys.list(orgId),
    queryFn: async () => {
      const result = await apiGet<Result<ShopCatalog[]>>(
        "/api/business/shop-catalogs",
      );
      if (!result.success) throw new Error(result.message);
      return result.data ?? [];
    },
    enabled: !!orgId,
  });

export function createShopCatalog(
  input: ShopCatalogInput,
): Promise<Result<ShopCatalog>> {
  return apiPost<Result<ShopCatalog>>("/api/business/shop-catalogs", input);
}

export function updateShopCatalog(
  guid: string,
  input: ShopCatalogInput,
): Promise<Result<ShopCatalog>> {
  return apiPut<Result<ShopCatalog>>(`/api/business/shop-catalogs/${guid}`, input);
}

export function resetShopCatalogLink(guid: string): Promise<Result<ShopCatalog>> {
  return apiPost<Result<ShopCatalog>>(
    `/api/business/shop-catalogs/${guid}/reset-link`,
    {},
  );
}

export function deleteShopCatalog(guid: string): Promise<Result<null>> {
  return apiDelete<Result<null>>(`/api/business/shop-catalogs/${guid}`);
}

export function buildShopCatalogUrl(catalog: ShopCatalog): string | null {
  return buildShopCatalogLinkUrl(window.location.origin, catalog);
}

export const publicShopCatalogQueryOptions = (source: PublicCardsSource) =>
  queryOptions({
    queryKey: publicCardsKeys.info(source),
    queryFn: () =>
      fetchPublicCards<ShopCatalogInfo>(
        source.basePath,
        "",
        new URLSearchParams(source.linkParams),
      ),
    retry: false,
  });

export function shopCatalogSource(
  catalogGuid: string,
  token: string | null,
): PublicCardsSource {
  return {
    basePath: PUBLIC_CARDS_SOURCE_PATHS.catalog,
    linkParams: token ? { token } : { [SHOP_CATALOG_GUID_PARAM]: catalogGuid },
  };
}

export const shopPhotoQueryOptions = (orgId: string | undefined) =>
  queryOptions({
    queryKey: shopCatalogKeys.photo(orgId),
    queryFn: async () => {
      const result = await apiGet<Result<ShopPhoto>>("/api/business/shop-photo");
      if (!result.success) throw new Error(result.message);
      return result.data ?? { url: null };
    },
    enabled: !!orgId,
  });

export function uploadShopPhoto(photo: File): Promise<Result<ShopPhoto>> {
  const form = new FormData();
  form.append(SHOP_PHOTO_UPLOAD_FIELD, photo);
  return apiPostForm<Result<ShopPhoto>>("/api/business/shop-photo", form);
}

export const shopLogosQueryOptions = (orgId: string | undefined, isEnabled: boolean) =>
  queryOptions({
    queryKey: shopCatalogKeys.logos(orgId),
    queryFn: async () => {
      const result = await apiGet<Result<ShopLogos>>("/api/business/shop-logos");
      if (!result.success) throw new Error(result.message);
      return result.data ?? { lightUrl: null, darkUrl: null };
    },
    enabled: !!orgId && isEnabled,
  });

export function uploadShopLogo(theme: ShopLogoTheme, logo: File): Promise<Result<ShopLogos>> {
  const form = new FormData();
  form.append(SHOP_LOGO_UPLOAD_FIELD, logo);
  return apiPostForm<Result<ShopLogos>>(`/api/business/shop-logos/${theme}`, form);
}

export function removeShopLogo(theme: ShopLogoTheme): Promise<Result<ShopLogos>> {
  return apiDelete<Result<ShopLogos>>(`/api/business/shop-logos/${theme}`);
}

export function removeShopPhoto(): Promise<Result<ShopPhoto>> {
  return apiDelete<Result<ShopPhoto>>("/api/business/shop-photo");
}
