import { AppShell } from "@/app/app-shell";
import { loadMarketingPage } from "@/app/marketing-pages";
import { routes } from "@/app/router";
import { profilesHostRoutes, storefrontRoutes } from "@/app/storefront-routes";
import { MARKETING_PAGES_HIDDEN } from "@/lib/constants/marketing-site";
import { IS_ORG_PROFILES_HOST, IS_ORG_STOREFRONT_HOST } from "@/lib/constants/org-domains";
import "@/index.css";
import { i18nReady, initialLanguage } from "@/lib/i18n";
import { trimTrailingSlashes } from "@/lib/pathname";
import { loadPiHost } from "@/lib/pi-host";
import {
  prerenderEnvSignature,
  searchChangesPrerenderedPage,
} from "@/lib/prerender-env";
import "@/lib/error-reporting";
import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";

performance.mark("app:modules-evaluated");
void loadPiHost();

const rootElement = document.getElementById("root")!;
const router = createBrowserRouter(
  IS_ORG_PROFILES_HOST ? profilesHostRoutes : IS_ORG_STOREFRONT_HOST ? storefrontRoutes : routes,
);
const app = (
  <StrictMode>
    <AppShell>
      <RouterProvider router={router} />
    </AppShell>
  </StrictMode>
);

const prerenderedPath = rootElement.dataset.prerenderedPath;
const canHydrate =
  !IS_ORG_PROFILES_HOST &&
  !IS_ORG_STOREFRONT_HOST &&
  !MARKETING_PAGES_HIDDEN &&
  !!prerenderedPath &&
  rootElement.hasChildNodes() &&
  prerenderedPath === trimTrailingSlashes(location.pathname) &&
  !searchChangesPrerenderedPage(location.search) &&
  initialLanguage === "en" &&
  rootElement.dataset.prerenderedEnv === prerenderEnvSignature();

if (canHydrate) {
  void Promise.all([i18nReady, loadMarketingPage(prerenderedPath)]).then(() =>
    hydrateRoot(rootElement, app),
  );
} else {
  createRoot(rootElement).render(app);
}
