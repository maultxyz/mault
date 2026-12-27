import { withNamespaces } from "@/lib/i18n";
import { WATCH_DISPLAY_ROUTE_PATH } from "@/lib/constants/public-cards";
import { lazyRoute } from "@/lib/route-chunks";
import {
  SHARED_CARD_PATH_PREFIX,
  SHARED_STORAGE_PATH_PREFIX,
  SHOP_CATALOG_PATH_PREFIX,
  SHORT_LINK_NOT_FOUND_PATH,
} from "@magic-vault/shared";
import type { RouteObject } from "react-router-dom";

const WatchPage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/watch"),
    ["common", "scanner", "cards", "collections"],
  ),
);
const SharedStoragePage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/shared-storage"),
    ["common", "storage", "cards"],
  ),
);
const SharedCardPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/shared-card"), ["common", "cards"]),
);
const ShopCatalogPage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/shop-catalog"),
    ["common", "business", "cards"],
  ),
);
const LinkNotFoundPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/link-not-found"), ["common"]),
);

export const SHARE_LINK_PAGE_BY_KIND = { collection: WatchPage, storage: SharedStoragePage } as const;

export const publicLinkPageRoutes: RouteObject[] = [
  { path: "/watch/:collectionGuid", element: <WatchPage /> },
  { path: WATCH_DISPLAY_ROUTE_PATH, element: <WatchPage /> },
  { path: `${SHARED_STORAGE_PATH_PREFIX}/:locationGuid`, element: <SharedStoragePage /> },
  { path: `${SHARED_CARD_PATH_PREFIX}/:scanGuid`, element: <SharedCardPage /> },
  { path: `${SHOP_CATALOG_PATH_PREFIX}/:catalogGuid`, element: <ShopCatalogPage /> },
  { path: SHORT_LINK_NOT_FOUND_PATH, element: <LinkNotFoundPage /> },
];
