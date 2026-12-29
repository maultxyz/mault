import { publicLinkPageRoutes } from "@/app/public-link-routes";
import ErrorPage from "@/app/routes/error";
import OrgStorefrontAppRedirect from "@/app/routes/org-storefront-app-redirect";
import { PublicPageLayout } from "@/components/public-page-layout";
import { ORG_PROFILE_ROUTE_PATH } from "@/lib/constants/org-profile";
import { withNamespaces } from "@/lib/i18n";
import { lazyRoute } from "@/lib/route-chunks";
import { STOREFRONT_SIGN_IN_CALLBACK_PATH } from "@magic-vault/shared";
import type { RouteObject } from "react-router-dom";

const OrgStorefrontPage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/org-storefront"),
    ["common", "org-profile", "business", "cards"],
  ),
);
const StorefrontSignInCallbackPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/storefront-sign-in-callback"), ["common", "auth"]),
);
const OrgStorefrontProfilePage = lazyRoute(
  withNamespaces(() => import("@/app/routes/org-storefront-profile"), ["common", "org-profile", "cards"]),
);

export const profilesHostRoutes: RouteObject[] = [
  {
    errorElement: <ErrorPage />,
    children: [
      { path: ORG_PROFILE_ROUTE_PATH, element: <OrgStorefrontProfilePage /> },
      { path: "*", element: <OrgStorefrontAppRedirect /> },
    ],
  },
];

export const storefrontRoutes: RouteObject[] = [
  {
    errorElement: <ErrorPage />,
    children: [
      { path: "/", element: <OrgStorefrontPage /> },
      { element: <PublicPageLayout />, children: publicLinkPageRoutes },
      { path: ORG_PROFILE_ROUTE_PATH, element: <OrgStorefrontProfilePage /> },
      { path: STOREFRONT_SIGN_IN_CALLBACK_PATH, element: <StorefrontSignInCallbackPage /> },
      { path: "*", element: <OrgStorefrontAppRedirect /> },
    ],
  },
];
