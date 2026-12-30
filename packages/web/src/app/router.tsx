import {
  MOBILE_SOCIAL_SIGN_IN_CALLBACK_PATH,
  STOREFRONT_SIGN_IN_PATH,
} from "@magic-vault/shared";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/hosting";
import {
  HOME_PATH,
  LIBRARY_PATH,
  MOBILE_ACCOUNT_PATH,
  MOBILE_SETUP_PATH,
  MOBILE_SCAN_PAIR_PATH,
  MOBILE_SCAN_PILE_PATH,
  MOBILE_SCAN_PATH,
  MOBILE_SORTER_PATH,
  PUBLIC_PATH_REDIRECTS,
} from "@/lib/constants/nav";
import type { LegacyMonitorRedirectProps } from "@/lib/interfaces/collections";
import {
  COLLECTIONS_PATH,
  collectionViewPath,
  PHONE_CAMERA_ROUTE_PATH,
  phoneCameraPath,
} from "@/lib/constants/collections";
import ErrorPage from "@/app/routes/error";
import { MarketingRoute } from "@/app/marketing-route";
import { MARKETING_PAGE_PATHS } from "@/lib/constants/marketing-pages";
import { RouteLoadingFallback } from "@/components/route-loading-fallback";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { usePiHostState } from "@/hooks/use-pi-host";
import { useRole } from "@/hooks/use-role";
import { useImpersonation } from "@/hooks/use-impersonation";
import { useIsLinkedPiLocalSession } from "@/hooks/use-linked-pi-local-session";
import { isCalibratePath } from "@/lib/calibrate-path";
import { PiLinkSetupGate } from "@/app/pi-link-setup-gate";
import { ScanningBlockedWhileImpersonating } from "@/components/scanning-blocked-while-impersonating";
import {
  ALL_NAMESPACES,
  APP_SHELL_NAMESPACES,
  withNamespaces,
} from "@/lib/i18n";
import { lazyRoute } from "@/lib/route-chunks";
import { BACKGROUND_TASKS_PATH } from "@/lib/constants/bulk-jobs";
import { MACHINES_ROUTE_PATH } from "@/lib/constants/machines";
import { WHATS_NEW_PATH } from "@/lib/constants/feature-highlights";
import { SORTERS_OVERVIEW_PATH } from "@/lib/constants/scanner";
import {
  STORAGE_LABELS_PATH,
  STORAGE_PATH,
  STORAGE_PICK_LIST_PATH,
} from "@/lib/constants/storage";
import {
  IN_PERSON_TRADE_PATH,
  SENT_TRADE_OFFER_PATH,
  TRADE_OFFER_PATH,
  TRADE_OFFER_COUNTER_PATH,
  TRADES_PATH,
} from "@/lib/constants/trade-offers";
import { LOOKING_FOR_IMPORT_PATH, LOOKING_FOR_PATH } from "@/lib/constants/looking-for-list";
import { STATS_PATH } from "@/lib/constants/stats";
import { SET_COMPLETION_PATH } from "@/lib/constants/set-completion";
import { CATALOG_CARD_ROUTE_PATH, SEARCH_PATH } from "@/lib/constants/search";
import { CONTROL_CARDS_PATH } from "@/lib/constants/control-cards";
import {
  MATCH_VALIDATIONS_ENABLED,
  MATCH_VALIDATIONS_PATH,
} from "@/lib/constants/match-validations";
import { PublicPageLayout } from "@/components/public-page-layout";
import { publicLinkPageRoutes } from "@/app/public-link-routes";
import { lazy, Suspense, useEffect } from "react";
import { runTasksOneByOneWhenIdle } from "@/lib/idle-tasks";
import {
  IDLE_ROUTE_PRELOAD_DELAY_MS,
  IDLE_ROUTE_PRELOAD_TIMEOUT_MS,
} from "@/lib/constants/timing";
import {
  type RouteObject,
  Navigate,
  Outlet,
  useLocation,
  useParams,
} from "react-router-dom";
import { PRESET_WORKFLOW_PATH, SORTING_RULES_PATH } from "@/lib/constants/bins";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import { RegroupedSettingsRoute } from "@/components/regrouped-settings-route";
import { ORG_PROFILE_ROUTE_PATH } from "@/lib/constants/org-profile";
import { AUTH_PROVIDER } from "@/lib/constants/auth";
import { SERVED_FROM_PI_BUNDLE } from "@/lib/constants/pi-bundle";
import { MARKETING_PAGES_HIDDEN } from "@/lib/constants/marketing-site";
import { HostedMarketingPageRedirect } from "@/app/hosted-marketing-page-redirect";
import {
  INTAKE_PATH,
  intakeReceiptPath,
  LEGACY_INTAKE_PATH,
  LEGACY_PICKS_VIEW,
  LEGACY_PICKS_VIEW_PARAM,
  ORDER_PARAM,
  BUSINESS_ACCURACY_PATH,
  BUSINESS_ACCURACY_VIEW,
  BUSINESS_OVERVIEW_VIEW_PARAM,
  BUSINESS_STAFF_PATH,
  BUSINESS_STAFF_VIEW,
  LISTED_CARDS_PATH,
  LISTINGS_PATH,
  ORDERS_PATH,
  PICK_IMPORT_PATH,
  PACKING_SLIPS_PATH,
  PICK_BATCH_PATH,
  PICKS_PATH,
  PRICE_LABELS_PATH,
  RESERVATIONS_PATH,
  SALES_PATH,
  BUSINESS_PRICING_PATH,
  LEGACY_PRICING_RULE_PATH_PATTERN,
  SHOP_CATALOGS_PATH,
  SHOP_CATALOG_EDIT_ROUTE_PATH,
  SHOP_CATALOG_NEW_PATH,
  picksPath,
  LEGACY_REPORTS_PATH,
  PRICE_REVIEW_PATH,
  PRICING_RULE_PATH_PATTERN,
} from "@/lib/constants/business";

const loadAuthGuard = () => import("@/app/routes/auth-guard");
const AuthGuard = lazy(loadAuthGuard);
const RequireCollectionDialog = lazy(() =>
  import("@/components/require-collection-dialog").then((module) => ({
    default: module.RequireCollectionDialog,
  })),
);
const LinkedPiCalibrationShell = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/linked-pi-calibration"),
    APP_SHELL_NAMESPACES,
  ),
);

const OrgProfilePage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/org-profile"),
    ["common", "org-profile", "cards"],
  ),
);
const NotFoundPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/not-found"), ["common", "landing"]),
);
const AuthPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/neon/auth"), ["common", "auth"]),
);
const MobileAuthCallbackPage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/neon/mobile-auth-callback"),
    ["common", "auth"],
  ),
);
const StorefrontSignInPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/storefront-sign-in"), ["common", "auth"]),
);
const AuthLocalPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/local/auth"), ["common", "auth"]),
);
const AuthJoinPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/local/join"), ["common", "auth"]),
);
const AuthForgotPasswordPage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/local/forgot-password"),
    ["common", "auth"],
  ),
);
const AuthResetPasswordPage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/local/reset-password"),
    ["common", "auth"],
  ),
);
const VerifyEmailPage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/app/neon/verify-email"),
    ALL_NAMESPACES,
  ),
);
const loadAppLayout = withNamespaces(
  () => import("@/app/routes/app/layout"),
  APP_SHELL_NAMESPACES,
);
const loadScannerPage = () => import("@/app/routes/app/index");
const loadHomePage = () => import("@/app/routes/app/home");
const HomePage = lazyRoute(loadHomePage);
const loadLibraryPage = () => import("@/app/routes/app/library");
const loadCollectionsPage = () => import("@/app/routes/app/collections");
const loadCollectionViewPage = () => import("@/app/routes/app/collection-view");
const loadStoragePage = () => import("@/app/routes/app/storage");
const loadStatsPage = withNamespaces(
  () => import("@/app/routes/app/stats"),
  ["stats"],
);
const LibraryPage = lazyRoute(loadLibraryPage);
const GlobalSearchRedirect = lazyRoute(() => import("@/app/routes/app/search"));
const CatalogCardPage = lazyRoute(() => import("@/app/routes/app/catalog-card"));
const AppLayout = lazyRoute(loadAppLayout);
const ScannerPage = lazyRoute(loadScannerPage);
const CollectionsPage = lazyRoute(loadCollectionsPage);
const CollectionViewPage = lazyRoute(loadCollectionViewPage);
const BinsPage = lazyRoute(() => import("@/app/routes/app/bins"));
const ValidateMatchesPage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/app/validate-matches"),
    ["matchValidations"],
  ),
);
const PresetWorkflowPage = lazyRoute(
  () => import("@/app/routes/app/preset-workflow"),
);
const CalibrateLayout = lazyRoute(() => import("@/app/routes/app/calibrate/layout"));
const CalibrateConnectionPage = lazyRoute(
  () => import("@/app/routes/app/calibrate/connection"),
);
const CalibrateSorterLayoutPage = lazyRoute(
  () => import("@/app/routes/app/calibrate/sorter-layout"),
);
const CalibrateTestPage = lazyRoute(() => import("@/app/routes/app/calibrate/test"));
const CalibrateScanRegionPage = lazyRoute(
  () => import("@/app/routes/app/calibrate/scan-region"),
);
const CalibrateCalibrationPage = lazyRoute(
  () => import("@/app/routes/app/calibrate/calibration"),
);
const AdminLayout = lazyRoute(
  withNamespaces(() => import("@/app/routes/app/admin/layout"), ["admin"]),
);
const AdminIndexPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/app/admin/index"), ["admin"]),
);
const AdminCardsPage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/app/admin/cards"),
    ["admin", "games"],
  ),
);
const AdminGameEditorPage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/app/admin/game-editor"),
    ["admin", "games"],
  ),
);
const AdminUsersPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/app/admin/users"), ["admin"]),
);
const AdminPlansPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/app/admin/plans"), ["admin"]),
);
const AdminDiscordPage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/app/admin/discord"),
    ["admin", "integrations"],
  ),
);
const AdminWhatsNewPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/app/admin/whats-new"), ["admin"]),
);
const AdminSoundsPage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/app/admin/sounds"),
    ["admin", "sounds"],
  ),
);
const AdminHardwarePage = lazyRoute(
  withNamespaces(() => import("@/app/routes/app/admin/hardware"), ["admin"]),
);
const AdminShortLinksPage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/app/admin/short-links"),
    ["admin"],
  ),
);
const AdminAppSettingsPage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/app/admin/app-settings"),
    ["admin"],
  ),
);
const AdminFeatureFlagsPage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/app/admin/feature-flags"),
    ["admin"],
  ),
);
const AdminReportsPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/app/admin/reports"), ["admin"]),
);
const AdminQueuesPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/app/admin/queues"), ["admin"]),
);
const AdminDeveloperPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/app/admin/developer"), ["admin"]),
);
const WhatsNewPage = lazyRoute(() => import("@/app/routes/app/whats-new"));
const MachinesPage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/app/machines"),
    ["common", "machines", "scanner", "settings", "cards"],
  ),
);
const PhoneCameraPage = lazyRoute(() => import("@/app/routes/app/phone-camera"));
const ScanPage = lazyRoute(() => import("@/app/routes/app/scan"));
const ScanPairPage = lazyRoute(() => import("@/app/routes/app/scan-pair"));
const ScanPilePage = lazyRoute(() => import("@/app/routes/app/scan-pile"));
const SorterPage = lazyRoute(() => import("@/app/routes/app/sorter"));
const MePage = lazyRoute(
  withNamespaces(() => import("@/app/routes/app/me"), ["health"]),
);
const MobileSetupPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/app/setup"), ["onboarding", "collections"]),
);
const SettingsLayout = lazyRoute(() => import("@/app/routes/app/settings/layout"));
const SettingsIndexRedirect = lazyRoute(
  () => import("@/app/routes/app/settings/index"),
);
const SettingsGeneralPage = lazyRoute(
  () => import("@/app/routes/app/settings/general"),
);
const SettingsOrganizationPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/app/settings/organization"), ["org-profile"]),
);
const SettingsBillingPage = lazyRoute(
  () => import("@/app/routes/app/settings/billing"),
);
const SettingsScanningPage = lazyRoute(
  () => import("@/app/routes/app/settings/scanning"),
);
const SettingsPricingPage = lazyRoute(
  () => import("@/app/routes/app/settings/pricing"),
);
const PriceReviewPage = lazyRoute(() => import("@/app/routes/app/price-review"));
const PricingRulePage = lazyRoute(
  () => import("@/app/routes/app/settings/pricing-rule"),
);
const LegacyPricingRuleRedirect = lazyRoute(
  () => import("@/app/routes/app/settings/pricing-rule-redirect"),
);
const SettingsBusinessPage = lazyRoute(
  () => import("@/app/routes/app/settings/business"),
);
const SettingsProfilePage = lazyRoute(
  withNamespaces(() => import("@/app/routes/app/settings/profile"), ["org-profile"]),
);
const LookingForPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/app/looking-for"), ["org-profile"]),
);
const LookingForImportPage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/app/looking-for-import"),
    ["org-profile", "csvImport"],
  ),
);
const SettingsLookingForPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/app/settings/looking-for"), ["org-profile"]),
);
const SettingsSoundsPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/app/settings/sounds"), ["sounds", "led-rules"]),
);
const SettingsIntegrationsPage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/app/settings/integrations"),
    ["integrations"],
  ),
);
const SettingsMarketplacesPage = lazyRoute(() => import("@/app/routes/app/settings/marketplaces"));
const SettingsExportsPage = lazyRoute(() => import("@/app/routes/app/settings/exports"));
const SettingsPreferencesPage = lazyRoute(
  () => import("@/app/routes/app/settings/preferences"),
);
const SettingsMembersPage = lazyRoute(
  () => import("@/app/routes/app/settings/members"),
);
const SettingsPublicPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/app/settings/public-page"), ["org-profile"]),
);
const SettingsSorterPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/app/settings/sorter"), ["cards"]),
);
const SettingsRaspberryPisPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/app/settings/raspberry-pis"), ["cards"]),
);
const SettingsNotificationsPage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/app/settings/notifications"),
    ["integrations", "notifications"],
  ),
);
const AccountPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/app/account"), ["account"]),
);
const BackgroundTasksPage = lazyRoute(() => import("@/app/routes/app/background-tasks"));
const HealthPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/app/health"), ["games", "health"]),
);
const SortersPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/app/sorters"), ["machines", "settings", "cards"]),
);
const StoragePage = lazyRoute(loadStoragePage);
const TradesPage = lazyRoute(() => import("@/app/routes/app/trades"));
const InPersonTradePage = lazyRoute(
  () => import("@/app/routes/app/in-person-trade"),
);
const TradeOfferRoutePage = lazyRoute(() => import("@/app/routes/app/trade-offer"));
const TradeOfferCounterPage = lazyRoute(() => import("@/app/routes/app/trade-offer-counter"));
const SentTradeOfferRoutePage = lazyRoute(
  () => import("@/app/routes/app/sent-trade-offer"),
);
const StoragePickListPage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/app/storage-pick-list"),
    ["csvImport"],
  ),
);
const StorageLabelsPage = lazyRoute(() => import("@/app/routes/app/storage-labels"));
const StatsPage = lazyRoute(loadStatsPage);
const SetsPage = lazyRoute(() => import("@/app/routes/app/sets"));
const BusinessOverviewPage = lazyRoute(
  withNamespaces(() => import("@/app/routes/app/business-overview"), ["stats"]),
);
const IntakePage = lazyRoute(() => import("@/app/routes/app/intake"));
const PicksPage = lazyRoute(() => import("@/app/routes/app/picks"));
const PriceLabelsPage = lazyRoute(() => import("@/app/routes/app/price-labels"));
const ReservationsPage = lazyRoute(() => import("@/app/routes/app/reservations"));
const BusinessStaffPage = lazyRoute(() => import("@/app/routes/app/business-staff"));
const BusinessAccuracyPage = lazyRoute(() => import("@/app/routes/app/business-accuracy"));
const BusinessListedCardsPage = lazyRoute(() => import("@/app/routes/app/business-listed-cards"));
const BusinessListingsPage = lazyRoute(() => import("@/app/routes/app/business-listings"));
const SalesPage = lazyRoute(() => import("@/app/routes/app/sales"));
const BusinessPricingPage = lazyRoute(() => import("@/app/routes/app/business-pricing"));
const ShopCatalogsPage = lazyRoute(() => import("@/app/routes/app/shop-catalogs"));
const ShopCatalogEditorPage = lazyRoute(() => import("@/app/routes/app/shop-catalog-editor"));
const PickBatchPage = lazyRoute(() => import("@/app/routes/app/pick-batch"));
const PackingSlipsPage = lazyRoute(() => import("@/app/routes/app/packing-slips"));
const PickImportPage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/app/pick-import"),
    ["common", "business", "csvImport"],
  ),
);
const ControlCardsPage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/app/control-cards"),
    ["common", "scanner", "cards"],
  ),
);
const IntakeReceiptPage = lazyRoute(
  withNamespaces(
    () => import("@/app/routes/app/intake-receipt"),
    ["common", "business"],
  ),
);

function AppChunkPreloader() {
  const isMobile = useIsMobile();
  const isLinkedPiLocalSession = useIsLinkedPiLocalSession();
  const isInApp = useLocation().pathname.startsWith("/app");
  useEffect(() => {
    if (isLinkedPiLocalSession) return;
    const ignoreFailure = () => {};
    loadAuthGuard().catch(ignoreFailure);
    loadAppLayout().catch(ignoreFailure);
    loadHomePage().catch(ignoreFailure);
  }, [isLinkedPiLocalSession]);
  useEffect(() => {
    if (!isInApp || isLinkedPiLocalSession) return;
    let cancelIdlePreload = () => {};
    const delayHandle = setTimeout(() => {
      cancelIdlePreload = runTasksOneByOneWhenIdle(
        [
          ...(!isMobile ? [loadScannerPage] : []),
          loadLibraryPage,
          loadCollectionViewPage,
          loadStatsPage,
          loadStoragePage,
          loadCollectionsPage,
        ],
        IDLE_ROUTE_PRELOAD_TIMEOUT_MS,
      );
    }, IDLE_ROUTE_PRELOAD_DELAY_MS);
    return () => {
      clearTimeout(delayHandle);
      cancelIdlePreload();
    };
  }, [isInApp, isMobile, isLinkedPiLocalSession]);
  return null;
}

function StaffGuard() {
  const { isStaff, isPending } = useRole();
  if (isPending) return null;
  if (!isStaff) return <Navigate to="/app" replace />;
  return <Outlet />;
}

function AdminGuard() {
  const { isAdmin, isPending } = useRole();
  if (isPending) return null;
  if (!isAdmin) return <Navigate to="/app/admin" replace />;
  return <Outlet />;
}

function BlockedWhileImpersonatingGuard() {
  const { isImpersonating } = useImpersonation();
  if (isImpersonating) return <ScanningBlockedWhileImpersonating />;
  return <Outlet />;
}

function DesktopOrPiHostGuard() {
  const isMobile = useIsMobile();
  const { pathname } = useLocation();
  const { piHost, settled } = usePiHostState();
  const onCalibrate = isCalibratePath(pathname);
  const onScanner = pathname === "/app" || pathname.startsWith("/app/cards/");
  const piPage = onCalibrate || onScanner;
  if (!isMobile) return <Outlet />;
  if (piPage && !settled) return null;
  if (piPage && piHost) return <Outlet />;
  return <Navigate to={HOME_PATH} replace />;
}

function MonitorIndexRedirect() {
  const isMobile = useIsMobile();
  return <Navigate to={isMobile ? LIBRARY_PATH : COLLECTIONS_PATH} replace />;
}

function LegacyMonitorRedirect({ toPhoneCamera = false }: LegacyMonitorRedirectProps) {
  const { collectionGuid = "" } = useParams();
  const { search } = useLocation();
  const pathname = toPhoneCamera
    ? phoneCameraPath(collectionGuid)
    : collectionViewPath(collectionGuid);
  return <Navigate to={{ pathname, search }} replace />;
}

function BusinessOverviewRoute() {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const legacyView = params.get(BUSINESS_OVERVIEW_VIEW_PARAM);
  params.delete(BUSINESS_OVERVIEW_VIEW_PARAM);
  if (legacyView === BUSINESS_STAFF_VIEW) {
    return <Navigate to={{ pathname: BUSINESS_STAFF_PATH, search: params.toString() }} replace />;
  }
  if (legacyView === BUSINESS_ACCURACY_VIEW) {
    return <Navigate to={{ pathname: BUSINESS_ACCURACY_PATH, search: params.toString() }} replace />;
  }
  return <BusinessOverviewPage />;
}

function LegacyIntakeRedirect() {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  if (params.get(LEGACY_PICKS_VIEW_PARAM) === LEGACY_PICKS_VIEW) {
    return <Navigate to={picksPath(params.get(ORDER_PARAM))} replace />;
  }
  return <Navigate to={`${INTAKE_PATH}${search}`} replace />;
}

function LegacyIntakeReceiptRedirect() {
  const { guid } = useParams();
  const { search } = useLocation();
  return <Navigate to={`${intakeReceiptPath(guid ?? "")}${search}`} replace />;
}

function AppLayoutOrLinkedPiCalibrationShell() {
  const isLinkedPiLocalSession = useIsLinkedPiLocalSession();
  if (isLinkedPiLocalSession) return <LinkedPiCalibrationShell />;
  return <AppLayout />;
}

function RequireCollectionGuard() {
  const isLinkedPiLocalSession = useIsLinkedPiLocalSession();
  if (isLinkedPiLocalSession) return <Outlet />;
  return (
    <>
      <Suspense fallback={null}>
        <RequireCollectionDialog />
      </Suspense>
      <Outlet />
    </>
  );
}

const marketingPageRoutes: RouteObject[] = [
  {
    path: MARKETING_PAGE_PATHS.home,
    element: <MarketingRoute path={MARKETING_PAGE_PATHS.home} />,
  },
  {
    path: MARKETING_PAGE_PATHS.features,
    element: <MarketingRoute path={MARKETING_PAGE_PATHS.features} />,
  },
  {
    path: MARKETING_PAGE_PATHS.build,
    element: <MarketingRoute path={MARKETING_PAGE_PATHS.build} />,
  },
  ...(IS_HOSTED_INSTANCE
    ? [
        {
          path: MARKETING_PAGE_PATHS.pricing,
          element: <MarketingRoute path={MARKETING_PAGE_PATHS.pricing} />,
        },
      ]
    : []),
  {
    path: MARKETING_PAGE_PATHS.selfHost,
    element: <MarketingRoute path={MARKETING_PAGE_PATHS.selfHost} />,
  },
  {
    path: MARKETING_PAGE_PATHS.discordBot,
    element: <MarketingRoute path={MARKETING_PAGE_PATHS.discordBot} />,
  },
  {
    path: MARKETING_PAGE_PATHS.chromeExtension,
    element: <MarketingRoute path={MARKETING_PAGE_PATHS.chromeExtension} />,
  },
  {
    path: MARKETING_PAGE_PATHS.mobileApp,
    element: <MarketingRoute path={MARKETING_PAGE_PATHS.mobileApp} />,
  },
  {
    path: MARKETING_PAGE_PATHS.download,
    element: <MarketingRoute path={MARKETING_PAGE_PATHS.download} />,
  },
];

const legalPageRoutes: RouteObject[] = [
  {
    path: MARKETING_PAGE_PATHS.privacy,
    element: <MarketingRoute path={MARKETING_PAGE_PATHS.privacy} />,
  },
  {
    path: MARKETING_PAGE_PATHS.terms,
    element: <MarketingRoute path={MARKETING_PAGE_PATHS.terms} />,
  },
];

const hiddenMarketingPageRoutes: RouteObject[] = [
  {
    path: MARKETING_PAGE_PATHS.home,
    element: <Navigate to={HOME_PATH} replace />,
  },
  ...[
    MARKETING_PAGE_PATHS.features,
    MARKETING_PAGE_PATHS.build,
    MARKETING_PAGE_PATHS.pricing,
    MARKETING_PAGE_PATHS.selfHost,
    MARKETING_PAGE_PATHS.discordBot,
    MARKETING_PAGE_PATHS.chromeExtension,
    MARKETING_PAGE_PATHS.mobileApp,
    MARKETING_PAGE_PATHS.download,
  ].map((path) => ({ path, element: <HostedMarketingPageRedirect /> })),
];

function homeRoutes(): RouteObject[] {
  if (SERVED_FROM_PI_BUNDLE) return piHostHomeRoutes;
  return MARKETING_PAGES_HIDDEN ? hiddenMarketingPageRoutes : marketingPageRoutes;
}

const piHostHomeRoutes: RouteObject[] = [
  {
    path: MARKETING_PAGE_PATHS.home,
    element: <Navigate to={HOME_PATH} replace />,
  },
];

export const routes: RouteObject[] = [
  {
    element: SERVED_FROM_PI_BUNDLE ? <PiLinkSetupGate /> : <Outlet />,
    errorElement: <ErrorPage />,
    children: [
      ...homeRoutes(),
      {
        element: <PublicPageLayout />,
        children: publicLinkPageRoutes,
      },
      {
        path: ORG_PROFILE_ROUTE_PATH,
        element: <OrgProfilePage />,
      },
      ...(SERVED_FROM_PI_BUNDLE ? [] : legalPageRoutes),
      ...Object.entries(PUBLIC_PATH_REDIRECTS).map(([path, target]) => ({
        path,
        element: <Navigate to={target} replace />,
      })),
      ...(AUTH_PROVIDER === "neon"
        ? [
            {
              path: MOBILE_SOCIAL_SIGN_IN_CALLBACK_PATH,
              element: <MobileAuthCallbackPage />,
            },
          ]
        : []),
      ...(IS_HOSTED_INSTANCE
        ? [{ path: STOREFRONT_SIGN_IN_PATH, element: <StorefrontSignInPage /> }]
        : []),
      {
        path: "/auth/:path",
        element: AUTH_PROVIDER === "local" ? <AuthLocalPage /> : <AuthPage />,
      },
      ...(AUTH_PROVIDER === "local"
        ? [
            { path: "/auth/join", element: <AuthJoinPage /> },
            {
              path: "/auth/forgot-password",
              element: <AuthForgotPasswordPage />,
            },
            {
              path: "/auth/reset-password",
              element: <AuthResetPasswordPage />,
            },
          ]
        : []),
      {
        element: (
          <>
            <AppChunkPreloader />
            <Suspense fallback={<RouteLoadingFallback />}>
              <AuthGuard />
            </Suspense>
          </>
        ),
        children: [
          {
            path: `${INTAKE_PATH}/:guid/receipt`,
            element: <IntakeReceiptPage />,
          },
          {
            path: PACKING_SLIPS_PATH,
            element: <PackingSlipsPage />,
          },
          {
            path: `${LEGACY_INTAKE_PATH}/:guid/receipt`,
            element: <LegacyIntakeReceiptRedirect />,
          },
          {
            path: "/app/verify-email",
            element:
              AUTH_PROVIDER === "local" ? (
                <Navigate to="/app" replace />
              ) : (
                <VerifyEmailPage />
              ),
          },
          {
            element: <AppLayoutOrLinkedPiCalibrationShell />,
            children: [
              {
                element: <DesktopOrPiHostGuard />,
                children: [
                  {
                    element: <RequireCollectionGuard />,
                    children: [
                      {
                        path: "/app",
                        element: <ScannerPage />,
                      },
                      {
                        path: "/app/cards/:scanId",
                        element: <ScannerPage />,
                      },
                      {
                        path: "/app/collections",
                        element: <CollectionsPage />,
                      },
                      {
                        path: "/app/collections/:collectionGuid/bins",
                        element: <Navigate to={SORTING_RULES_PATH} replace />,
                      },
                      {
                        path: "/app/calibrate",
                        children: [
                          {
                            element: <CalibrateLayout />,
                            children: [
                              {
                                index: true,
                                element: <Navigate to="connection" replace />,
                              },
                              {
                                path: "modules",
                                element: <Navigate to="../layout" replace />,
                              },
                              {
                                path: "connection",
                                element: <CalibrateConnectionPage />,
                              },
                              {
                                path: "layout",
                                element: <CalibrateSorterLayoutPage />,
                              },
                              {
                                path: "scan-region",
                                element: <CalibrateScanRegionPage />,
                              },
                              {
                                path: "calibration",
                                element: <CalibrateCalibrationPage />,
                              },
                              {
                                path: "test",
                                element: <CalibrateTestPage />,
                              },
                            ],
                          },
                        ],
                      },
                    ],
                  },
                  {
                    path: SORTERS_OVERVIEW_PATH,
                    element: <SortersPage />,
                  },
                  {
                    path: LEGACY_REPORTS_PATH,
                    element: <Navigate to={STATS_PATH} replace />,
                  },
                ],
              },
              {
                element: <StaffGuard />,
                children: [
                  {
                    path: "/app/admin",
                    element: <AdminLayout />,
                    children: [
                      {
                        index: true,
                        element: <AdminIndexPage />,
                      },
                      {
                        path: "cards",
                        element: <AdminCardsPage />,
                      },
                      {
                        path: "cards/games/new",
                        element: <AdminGameEditorPage />,
                      },
                      {
                        path: "cards/games/:guid",
                        element: <AdminGameEditorPage />,
                      },
                      {
                        path: "games",
                        element: <Navigate to="../cards" replace />,
                      },
                      {
                        path: "users",
                        element: <AdminUsersPage />,
                      },
                      {
                        element: <AdminGuard />,
                        children: [
                          {
                            path: "plans",
                            element: <AdminPlansPage />,
                          },
                        ],
                      },
                      {
                        path: "discord",
                        element: <AdminDiscordPage />,
                      },
                      {
                        path: "whats-new",
                        element: <AdminWhatsNewPage />,
                      },
                      {
                        path: "sounds",
                        element: <AdminSoundsPage />,
                      },
                      {
                        path: "discord-channels",
                        element: <Navigate to="../discord" replace />,
                      },
                      {
                        path: "announcements",
                        element: <Navigate to="../discord" replace />,
                      },
                      {
                        path: "deleted",
                        element: <Navigate to="../users" replace />,
                      },
                      {
                        path: "unmatched",
                        element: <Navigate to="../users" replace />,
                      },
                      {
                        path: "short-links",
                        element: <AdminShortLinksPage />,
                      },
                      {
                        path: "reports",
                        element: <AdminReportsPage />,
                      },
                      {
                        path: "queues",
                        element: <AdminQueuesPage />,
                      },
                      {
                        path: "feature-flags",
                        element: <AdminFeatureFlagsPage />,
                      },
                      {
                        element: <AdminGuard />,
                        children: [
                          {
                            path: "app-settings",
                            element: <AdminAppSettingsPage />,
                          },
                        ],
                      },
                      {
                        path: "hardware",
                        element: <AdminHardwarePage />,
                      },
                      {
                        path: "servos",
                        element: <Navigate to="../hardware" replace />,
                      },
                      {
                        path: "device",
                        element: <Navigate to="../hardware" replace />,
                      },
                      {
                        element: <AdminGuard />,
                        children: [
                          {
                            path: "developer",
                            element: <AdminDeveloperPage />,
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
              {
                path: HOME_PATH,
                element: <HomePage />,
              },
              {
                path: MACHINES_ROUTE_PATH,
                element: <MachinesPage />,
              },
              {
                path: WHATS_NEW_PATH,
                element: <WhatsNewPage />,
              },
              {
                path: LIBRARY_PATH,
                element: <LibraryPage />,
              },
              {
                path: SEARCH_PATH,
                element: <GlobalSearchRedirect />,
              },
              {
                path: CATALOG_CARD_ROUTE_PATH,
                element: <CatalogCardPage />,
              },
              {
                element: <RequireCollectionGuard />,
                children: [
                  {
                    path: "/app/collections/:collectionGuid",
                    element: <CollectionViewPage />,
                  },
                  {
                    path: "/app/collections/:collectionGuid/cards/:scanId",
                    element: <CollectionViewPage />,
                  },
                ],
              },
              {
                path: "/app/monitor",
                element: <MonitorIndexRedirect />,
              },
              {
                path: "/app/monitor/:collectionGuid",
                element: <LegacyMonitorRedirect />,
              },
              {
                path: "/app/monitor/:collectionGuid/camera",
                element: <LegacyMonitorRedirect toPhoneCamera />,
              },
              {
                element: <BlockedWhileImpersonatingGuard />,
                children: [
                  {
                    path: PHONE_CAMERA_ROUTE_PATH,
                    element: <PhoneCameraPage />,
                  },
                  {
                    path: MOBILE_SCAN_PATH,
                    element: <ScanPage />,
                  },
                  {
                    path: MOBILE_SCAN_PAIR_PATH,
                    element: <ScanPairPage />,
                  },
                  {
                    path: MOBILE_SCAN_PILE_PATH,
                    element: <ScanPilePage />,
                  },
                  {
                    path: MOBILE_SORTER_PATH,
                    element: <SorterPage />,
                  },
                ],
              },
              {
                path: STORAGE_PATH,
                element: <StoragePage />,
              },
              {
                path: TRADES_PATH,
                element: <TradesPage />,
              },
              {
                path: LOOKING_FOR_PATH,
                element: <LookingForPage />,
              },
              {
                path: LOOKING_FOR_IMPORT_PATH,
                element: <LookingForImportPage />,
              },
              {
                path: IN_PERSON_TRADE_PATH,
                element: <InPersonTradePage />,
              },
              {
                path: TRADE_OFFER_PATH,
                element: <TradeOfferRoutePage />,
              },
              {
                path: TRADE_OFFER_COUNTER_PATH,
                element: <TradeOfferCounterPage />,
              },
              {
                path: SENT_TRADE_OFFER_PATH,
                element: <SentTradeOfferRoutePage />,
              },
              {
                path: STORAGE_PICK_LIST_PATH,
                element: <StoragePickListPage />,
              },
              {
                path: STORAGE_LABELS_PATH,
                element: <StorageLabelsPage />,
              },
              {
                path: ORDERS_PATH,
                element: <BusinessOverviewRoute />,
              },
              {
                path: BUSINESS_STAFF_PATH,
                element: <BusinessStaffPage />,
              },
              {
                path: BUSINESS_ACCURACY_PATH,
                element: <BusinessAccuracyPage />,
              },
              {
                path: LISTINGS_PATH,
                element: <BusinessListingsPage />,
              },
              {
                path: LISTED_CARDS_PATH,
                element: <BusinessListedCardsPage />,
              },
              {
                path: INTAKE_PATH,
                element: <IntakePage />,
              },
              {
                path: PICKS_PATH,
                element: <PicksPage />,
              },
              {
                path: PICK_IMPORT_PATH,
                element: <PickImportPage />,
              },
              {
                path: PRICE_LABELS_PATH,
                element: <PriceLabelsPage />,
              },
              {
                path: RESERVATIONS_PATH,
                element: <ReservationsPage />,
              },
              {
                path: SALES_PATH,
                element: <SalesPage />,
              },
              {
                path: BUSINESS_PRICING_PATH,
                element: <BusinessPricingPage />,
              },
              {
                path: SHOP_CATALOGS_PATH,
                element: <ShopCatalogsPage />,
              },
              {
                path: SHOP_CATALOG_NEW_PATH,
                element: <ShopCatalogEditorPage />,
              },
              {
                path: SHOP_CATALOG_EDIT_ROUTE_PATH,
                element: <ShopCatalogEditorPage />,
              },
              {
                path: PICK_BATCH_PATH,
                element: <PickBatchPage />,
              },
              {
                path: LEGACY_INTAKE_PATH,
                element: <LegacyIntakeRedirect />,
              },
              {
                element: <RequireCollectionGuard />,
                children: [
                  {
                    path: SORTING_RULES_PATH,
                    element: <BinsPage />,
                  },
                  {
                    path: PRESET_WORKFLOW_PATH,
                    element: <PresetWorkflowPage />,
                  },
                ],
              },
              {
                path: MOBILE_ACCOUNT_PATH,
                element: <MePage />,
              },
              {
                path: MOBILE_SETUP_PATH,
                element: <MobileSetupPage />,
              },
              {
                path: PRICE_REVIEW_PATH,
                element: <PriceReviewPage />,
              },
              {
                path: PRICING_RULE_PATH_PATTERN,
                element: <PricingRulePage />,
              },
              {
                path: LEGACY_PRICING_RULE_PATH_PATTERN,
                element: <LegacyPricingRuleRedirect />,
              },
              {
                path: SETTINGS_PATHS.root,
                element: <SettingsLayout />,
                children: [
                  { index: true, element: <SettingsIndexRedirect /> },
                  {
                    path: "general",
                    element: (
                      <RegroupedSettingsRoute legacyPath="general">
                        <SettingsGeneralPage />
                      </RegroupedSettingsRoute>
                    ),
                  },
                  { path: "preferences", element: <SettingsPreferencesPage /> },
                  { path: "members", element: <SettingsMembersPage /> },
                  { path: "public-page", element: <SettingsPublicPage /> },
                  { path: "sorter", element: <SettingsSorterPage /> },
                  {
                    path: "organization",
                    element: <SettingsOrganizationPage />,
                  },
                  { path: "billing", element: <SettingsBillingPage /> },
                  { path: "scanning", element: <SettingsScanningPage /> },
                  { path: "pricing", element: <SettingsPricingPage /> },
                  { path: "business", element: <SettingsBusinessPage /> },
                  { path: "marketplaces", element: <SettingsMarketplacesPage /> },
                  {
                    path: "profile",
                    element: (
                      <RegroupedSettingsRoute legacyPath="profile">
                        <SettingsProfilePage />
                      </RegroupedSettingsRoute>
                    ),
                  },
                  {
                    path: "looking-for",
                    element: (
                      <RegroupedSettingsRoute legacyPath="looking-for">
                        <SettingsLookingForPage />
                      </RegroupedSettingsRoute>
                    ),
                  },
                  { path: "sounds", element: <SettingsSoundsPage /> },
                  {
                    path: "led-rules",
                    element: <Navigate to={SETTINGS_PATHS.sounds} replace />,
                  },
                  {
                    path: "notifications",
                    element: <SettingsNotificationsPage />,
                  },
                  {
                    path: "integrations",
                    element: <SettingsIntegrationsPage />,
                  },
                  { path: "exports", element: <SettingsExportsPage /> },
                  {
                    path: "raspberry-pis",
                    element: (
                      <RegroupedSettingsRoute legacyPath="raspberry-pis">
                        <SettingsRaspberryPisPage />
                      </RegroupedSettingsRoute>
                    ),
                  },
                ],
              },
              {
                path: "/app/sounds",
                element: <Navigate to={SETTINGS_PATHS.sounds} replace />,
              },
              {
                path: "/app/integrations",
                element: <Navigate to={SETTINGS_PATHS.integrations} replace />,
              },
              {
                path: "/app/health",
                element: <HealthPage />,
              },
              {
                path: BACKGROUND_TASKS_PATH,
                element: <BackgroundTasksPage />,
              },
              {
                path: CONTROL_CARDS_PATH,
                element: <ControlCardsPage />,
              },
              ...(MATCH_VALIDATIONS_ENABLED
                ? [
                    {
                      path: MATCH_VALIDATIONS_PATH,
                      element: <ValidateMatchesPage />,
                    },
                  ]
                : []),
              {
                path: STATS_PATH,
                element: <StatsPage />,
              },
              {
                path: SET_COMPLETION_PATH,
                element: <SetsPage />,
              },
              {
                path: "/app/account/:path",
                element: <AccountPage />,
              },
            ],
          },
        ],
      },
      {
        path: "*",
        element: <NotFoundPage />,
      },
    ],
  },
];
