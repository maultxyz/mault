import { publicLinkPageRoutes } from "@/app/public-link-routes";
import ErrorPage from "@/app/routes/error";
import OrgStorefrontAppRedirect from "@/app/routes/org-storefront-app-redirect";
import { PublicPageLayout } from "@/components/public-page-layout";
import { ORG_PROFILE_ROUTE_PATH } from "@/lib/constants/org-profile";
import { withNamespaces } from "@/lib/i18n";
import { lazyRoute } from "@/lib/route-chunks";
import { SHORT_LINK_PATH_PREFIX } from "@magic-vault/shared";
import type { RouteObject } from "react-router-dom";

const OrgStorefrontPage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/org-storefront"),
    ["common", "org-profile", "business", "cards"],
  ),
);
const OrgStorefrontProfilePage = lazyRoute(
  withNamespaces(() => import("@/app/routes/org-storefront-profile"), ["common", "org-profile", "cards"]),
);
const OrgStorefrontShortLinkPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/org-storefront-short-link"), ["common"]),
);

export const storefrontRoutes: RouteObject[] = [
  {
    errorElement: <ErrorPage />,
    children: [
      { path: "/", element: <OrgStorefrontPage /> },
      { path: `${SHORT_LINK_PATH_PREFIX}/:shortCode`, element: <OrgStorefrontShortLinkPage /> },
      { element: <PublicPageLayout />, children: publicLinkPageRoutes },
      { path: ORG_PROFILE_ROUTE_PATH, element: <OrgStorefrontProfilePage /> },
      { path: "*", element: <OrgStorefrontAppRedirect /> },
    ],
  },
];
