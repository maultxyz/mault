import {
  SHOP_LOGO_UPLOAD_FIELD,
  SHOP_PHOTO_UPLOAD_FIELD,
  buildShopCatalogLinkUrl,
  type Result,
  type ShopCatalog,
  type ShopCatalogInput,
  type ShopLogos,
  type ShopLogoTheme,
  type ShopPhoto,
} from "@magic-vault/shared";
import { queryOptions } from "@tanstack/react-query";
import { apiDelete, apiGet, apiPost, apiPostForm, apiPut, unwrap } from "@/lib/api/client";
import type { ShopPhotoUpload } from "@/lib/interfaces/shop-catalogs";
import { WEB_URL } from "@/lib/constants/config";
import { QUERY_STALE_MS } from "@/lib/constants/query";

export const shopCatalogsQueryOptions = (orgId: string | null, enabled: boolean) =>
  queryOptions({
    queryKey: ["business", "shop-catalogs", orgId] as const,
    queryFn: () => unwrap(apiGet<Result<ShopCatalog[]>>("/api/business/shop-catalogs")),
    enabled: !!orgId && enabled,
    staleTime: QUERY_STALE_MS,
  });

export function createShopCatalog(input: ShopCatalogInput): Promise<ShopCatalog> {
  return unwrap(apiPost<Result<ShopCatalog>>("/api/business/shop-catalogs", input));
}

export function updateShopCatalog(guid: string, input: ShopCatalogInput): Promise<ShopCatalog> {
  return unwrap(apiPut<Result<ShopCatalog>>(`/api/business/shop-catalogs/${guid}`, input));
}

export function resetShopCatalogLink(guid: string): Promise<ShopCatalog> {
  return unwrap(apiPost<Result<ShopCatalog>>(`/api/business/shop-catalogs/${guid}/reset-link`));
}

export function deleteShopCatalog(guid: string): Promise<unknown> {
  return unwrap(apiDelete<Result<unknown>>(`/api/business/shop-catalogs/${guid}`));
}

export function buildShopCatalogUrl(catalog: ShopCatalog): string | null {
  return buildShopCatalogLinkUrl(WEB_URL, catalog);
}

export const shopPhotoQueryOptions = (orgId: string | null, enabled: boolean) =>
  queryOptions({
    queryKey: ["business", "shop-photo", orgId] as const,
    queryFn: () => unwrap(apiGet<Result<ShopPhoto>>("/api/business/shop-photo")),
    enabled: !!orgId && enabled,
    staleTime: QUERY_STALE_MS,
  });

function shopImageForm(field: string, upload: ShopPhotoUpload): FormData {
  const form = new FormData();
  form.append(field, {
    uri: upload.uri,
    name: upload.fileName,
    type: upload.mimeType,
  } as unknown as Blob);
  return form;
}

export const shopLogosQueryOptions = (orgId: string | null, enabled: boolean) =>
  queryOptions({
    queryKey: ["business", "shop-logos", orgId] as const,
    queryFn: () => unwrap(apiGet<Result<ShopLogos>>("/api/business/shop-logos")),
    enabled: !!orgId && enabled,
    staleTime: QUERY_STALE_MS,
  });

export function uploadShopLogo(theme: ShopLogoTheme, upload: ShopPhotoUpload): Promise<ShopLogos> {
  return unwrap(apiPostForm<Result<ShopLogos>>(`/api/business/shop-logos/${theme}`, shopImageForm(SHOP_LOGO_UPLOAD_FIELD, upload)));
}

export function removeShopLogo(theme: ShopLogoTheme): Promise<ShopLogos> {
  return unwrap(apiDelete<Result<ShopLogos>>(`/api/business/shop-logos/${theme}`));
}

export function uploadShopPhoto(upload: ShopPhotoUpload): Promise<ShopPhoto> {
  return unwrap(apiPostForm<Result<ShopPhoto>>("/api/business/shop-photo", shopImageForm(SHOP_PHOTO_UPLOAD_FIELD, upload)));
}

export function removeShopPhoto(): Promise<ShopPhoto> {
  return unwrap(apiDelete<Result<ShopPhoto>>("/api/business/shop-photo"));
}
