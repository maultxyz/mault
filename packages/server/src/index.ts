import "./lib/console-timestamps";
import "./lib/redact-console-errors";
import "./lib/disable-onnx-telemetry";
import { scanTimingsRouter } from "./routes/scan-timings";

import { serve } from "@hono/node-server";
import { createNodeWebSocket } from "@hono/node-ws";
import { piCameraRouter } from "./routes/pi-camera";
import { piHostsRouter } from "./routes/pi-hosts";
import { createPiLinkDeviceRouter } from "./routes/pi-link";
import { createPiHostCameraRouter } from "./routes/pi-hosts/camera";
import { setPiScanApi } from "./lib/pi-scan/api";
import { localPiScanApi } from "./lib/pi-scan/local-api";
import { priceUnpricedCardsSoon } from "./lib/new-card-pricing";
import { onCollectionCardsChanged } from "./lib/session-stream";
import { scheduleMarketplaceStockSync } from "./lib/marketplace-sync/stock-sync";
import { MARKETPLACE_STOCK_SYNC_WRITE_PATHS } from "./lib/constants/marketplace-sync";
import { syncMarketplaceStockAfterWrites } from "./middleware/marketplace-stock-sync";
import { APP_BOOTSTRAP_PATH, BLOCKED_GUESTS_PATH, PI_HOSTS_PATH, PI_LINK_DEVICE_PATH } from "@magic-vault/shared";
import { piUpdateRouter } from "./routes/pi-update";
import { createPiSerialRouter, createPiSorterRouter } from "./routes/pi-serial";
import { PI_SERIAL_PATH, PI_SORTER_PATH } from "./lib/constants/pi-serial";
import {
  API_KEEP_ALIVE_TIMEOUT_MS,
  API_PORT,
  getApiHost,
  PUBLIC_REQUEST_BODY_MAX_BYTES,
  REQUEST_BODY_MAX_BYTES,
  WEBSOCKET_MAX_MESSAGE_BYTES,
} from "./lib/constants/server";
import { PI_SCAN_SESSION_PATH, piScanRouter } from "./routes/pi-scan";
import { Hono } from "hono";
import {
  ADMIN_FEATURE_HIGHLIGHT_MEDIA_PATH,
  FEATURE_HIGHLIGHTS_PATH,
  MACHINES_PATH,
  PLAN_PREVIEW_HEADER,
  PUBLIC_API_KEY_HEADER,
  SHARE_LINK_GUEST_KEY_HEADER,
  SYNC_API_PATH,
  SYSTEM_BENCHMARK_PATH,
} from "@magic-vault/shared";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { FEATURE_HIGHLIGHT_MEDIA_UPLOAD_BODY_MAX_BYTES } from "./lib/constants/feature-highlights";
import { getWebUrl } from "./lib/constants/urls";
import type { AppEnv } from "./middleware/auth";
import {
  compressResponses,
  shouldCompressResponses,
} from "./middleware/compression";
import { adminRouter } from "./routes/admin";
import { announcementsRouter } from "./routes/announcements";
import { featureHighlightsRouter } from "./routes/feature-highlights";
import { apiKeysRouter } from "./routes/api-keys";
import { syncApiRouter } from "./routes/sync-api";
import { billingRouter } from "./routes/billing";
import { featureFlagsRouter } from "./routes/feature-flags";
import { businessRouter } from "./routes/business";
import { bulkJobsRouter } from "./routes/bulk-jobs";
import { scanPhotoZipsRouter } from "./routes/scan-photo-zips";
import { cardHoldsRouter } from "./routes/card-holds";
import { tradeOffersRouter } from "./routes/trade-offers";
import { cardReservationsRouter } from "./routes/card-reservations";
import { shareLinksRouter } from "./routes/share-links";
import { importTemplatesRouter } from "./routes/import-templates";
import { appBootstrapRoute } from "./routes/app-bootstrap";
import { sortBinsRouter } from "./routes/bins";
import { presetWorkflowsRouter } from "./routes/preset-workflows";
import { botRouter } from "./routes/bot";
import { cardRouter } from "./routes/card";
import { collectionsRouter } from "./routes/collections";
import { overviewRouter } from "./routes/overview";
import { blockedGuestsRouter } from "./routes/blocked-guests";
import { statsRouter } from "./routes/stats";
import { leaderboardRouter } from "./routes/leaderboard";
import {
  hostedStatsSyncRouter,
  selfHostedStatsSyncRouter,
} from "./routes/stats-sync";
import { matchValidationsRouter } from "./routes/match-validations";
import { isHostedInstance } from "./lib/hosting";
import { devicesRouter } from "./routes/devices";
import { machinesRouter } from "./routes/machines";
import { startPiHostMachineStatusPublisher } from "./lib/pi-scan/machine-status";
import { gamesRouter } from "./routes/games";
import { impersonationRouter } from "./routes/impersonation";
import { localAuthRouter } from "./routes/local-auth";
import { meRouter } from "./routes/me";
import { storefrontAuthRouter } from "./routes/storefront-auth";
import { notificationsRouter } from "./routes/notifications";
import { orgSettingsRouter } from "./routes/org-settings";
import { orgDomainsRouter } from "./routes/org-domains";
import { orgProfileRouter } from "./routes/org-profile";
import { lookingForListRouter } from "./routes/looking-for-list";
import { publicRouter } from "./routes/public";
import { integrationsRouter } from "./routes/integrations";
import { manapoolRouter } from "./routes/manapool";
import { manapoolCallbackRouter } from "./routes/manapool/callback";
import { soundsRouter } from "./routes/sounds";
import { ledRulesRouter } from "./routes/led-rules";
import { orgEventsRouter } from "./routes/org-events";
import { csvExportTemplatesRouter } from "./routes/csv-export-templates";
import { createSorterLinkRouter } from "./routes/sorter-link";
import { storageLocationsRouter } from "./routes/storage-locations";
import { streamRoute } from "./routes/stream";
import { systemBenchmarkRouter } from "./routes/system-benchmark";
import { publicApiRouter } from "./routes/v1";
import { webhooksRouter } from "./routes/webhooks";
import { reportServerError } from "./lib/error-reporting";
import {
  PUBLIC_API_EXPOSED_HEADERS,
  PUBLIC_API_PATH_PREFIX,
} from "./lib/constants/api-keys";
import { loadPlanConfig } from "./lib/plan-config";
import { startServerLoadLog } from "./lib/server-load-log";
import { stopServerOnTerminationSignal } from "./lib/server-shutdown";
import { startWebhookWorkers } from "./lib/webhooks/event-outbox";
import { startDeviceOfflineAlerts } from "./lib/device-alerts";
import { startInventorySnapshots } from "./lib/inventory";
import { flushApiUsage, startApiUsageFlushing } from "./lib/api-usage";
import { startCardMatchIndexWarmup } from "./lib/card-match-index";
import { CardMatchUnavailableError } from "./lib/card-match-unavailable";
import { PrivateCardsNeedPrivateLocationError } from "./lib/private-inventory";
import { startPriceSyncFollowUps } from "./lib/price-sync-follow-up";
import { startUnfinishedBulkJobs } from "./lib/bulk-jobs/runner";
import { startShortLinkStartupSync } from "./lib/short-links";
import { startStatsSyncSchedule } from "./lib/stats-sync-connection";

const app = new Hono<AppEnv>();
const { injectWebSocket, upgradeWebSocket, wss } = createNodeWebSocket({ app });
wss.options.maxPayload = WEBSOCKET_MAX_MESSAGE_BYTES;

const appCors = cors({
  origin: getWebUrl(),
  allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  allowHeaders: [
    "Content-Type",
    "Authorization",
    "X-Org-Id",
    PLAN_PREVIEW_HEADER,
    SHARE_LINK_GUEST_KEY_HEADER,
  ],
});
const publicApiCors = cors({
  origin: "*",
  allowMethods: ["GET", "POST", "DELETE"],
  allowHeaders: ["Content-Type", PUBLIC_API_KEY_HEADER],
  exposeHeaders: PUBLIC_API_EXPOSED_HEADERS,
});

app.use((c, next) =>
  c.req.path.startsWith(PUBLIC_API_PATH_PREFIX)
    ? publicApiCors(c, next)
    : appCors(c, next),
);

const payloadTooLarge = bodyLimit({
  maxSize: REQUEST_BODY_MAX_BYTES,
  onError: (c) => c.json({ success: false, message: "Payload too large." }, 413),
});
const publicPayloadTooLarge = bodyLimit({
  maxSize: PUBLIC_REQUEST_BODY_MAX_BYTES,
  onError: (c) => c.json({ success: false, message: "Payload too large." }, 413),
});
const featureHighlightMediaPayloadTooLarge = bodyLimit({
  maxSize: FEATURE_HIGHLIGHT_MEDIA_UPLOAD_BODY_MAX_BYTES,
  onError: (c) => c.json({ success: false, message: "Payload too large." }, 413),
});
app.use((c, next) =>
  c.req.path.startsWith("/public/")
    ? publicPayloadTooLarge(c, next)
    : c.req.path === ADMIN_FEATURE_HIGHLIGHT_MEDIA_PATH
      ? featureHighlightMediaPayloadTooLarge(c, next)
      : payloadTooLarge(c, next),
);

if (shouldCompressResponses()) app.use(compressResponses);

if (process.env.AUTH_PROVIDER === "local") {
  app.route("/local-auth", localAuthRouter);
}

app.route("/bot", botRouter);
app.route("/me", meRouter);
app.route(APP_BOOTSTRAP_PATH, appBootstrapRoute);
app.route("/storefront-auth", storefrontAuthRouter);
app.route("/cards", cardRouter);
app.route("/bins", sortBinsRouter);
app.route("/preset-workflows", presetWorkflowsRouter);
app.route("/collections", collectionsRouter);
app.route("/overview", overviewRouter);
app.route("/stats", statsRouter);
app.route("/leaderboard", leaderboardRouter);
if (isHostedInstance()) {
  app.route("/match-validations", matchValidationsRouter);
  app.route("/stats-sync", hostedStatsSyncRouter);
} else {
  app.route("/stats-sync", selfHostedStatsSyncRouter);
}
app.route("/devices", devicesRouter);
app.route(MACHINES_PATH, machinesRouter);
app.route("/games", gamesRouter);
app.route("/announcements", announcementsRouter);
app.route(FEATURE_HIGHLIGHTS_PATH, featureHighlightsRouter);
app.route("/notifications", notificationsRouter);
app.route("/org-settings", orgSettingsRouter);
app.route("/scan-timings", scanTimingsRouter);
app.route("/org-profile", orgProfileRouter);
app.route("/org-domains", orgDomainsRouter);
app.route("/looking-for-list", lookingForListRouter);
app.route("/sounds", soundsRouter);
app.route("/led-rules", ledRulesRouter);
app.route("/csv-export-templates", csvExportTemplatesRouter);
app.route("/org-events", orgEventsRouter);
app.route("/storage-locations", storageLocationsRouter);
for (const path of MARKETPLACE_STOCK_SYNC_WRITE_PATHS) app.use(path, syncMarketplaceStockAfterWrites);
app.route("/integrations", integrationsRouter);
app.route("/manapool", manapoolRouter);
app.route("/api-keys", apiKeysRouter);
app.route("/webhooks", webhooksRouter);
app.route("/billing", billingRouter);
app.route("/feature-flags", featureFlagsRouter);
app.route("/business", businessRouter);
app.route("/bulk-jobs", bulkJobsRouter);
app.route("/scan-photo-zips", scanPhotoZipsRouter);
app.route("/card-holds", cardHoldsRouter);
app.route("/trade-offers", tradeOffersRouter);
app.route(BLOCKED_GUESTS_PATH, blockedGuestsRouter);
app.route("/card-reservations", cardReservationsRouter);
app.route("/share-links", shareLinksRouter);
app.route("/import-templates", importTemplatesRouter);
app.route("/admin", adminRouter);
app.route("/admin", impersonationRouter);
app.route("/public/manapool", manapoolCallbackRouter);
app.route("/public", publicRouter);
app.route("/pi-camera", piCameraRouter);
app.route("/pi-update", piUpdateRouter);
app.route(PI_SCAN_SESSION_PATH, piScanRouter);
app.route(PI_SERIAL_PATH, createPiSerialRouter(upgradeWebSocket));
app.route(PI_SORTER_PATH, createPiSorterRouter(upgradeWebSocket));
app.route("/stream", streamRoute);
app.route(SYSTEM_BENCHMARK_PATH, systemBenchmarkRouter);
app.route("/sorter-link", createSorterLinkRouter(upgradeWebSocket));
app.route(PI_HOSTS_PATH, createPiHostCameraRouter(upgradeWebSocket));
app.route(PI_HOSTS_PATH, piHostsRouter);
app.route(PI_LINK_DEVICE_PATH, createPiLinkDeviceRouter(upgradeWebSocket));
app.route("/v1", publicApiRouter);
app.route(SYNC_API_PATH, syncApiRouter);

app.onError((err, c) => {
  if (err instanceof CardMatchUnavailableError) {
    console.warn(`[card-match] ${c.req.method} ${c.req.path} answered 503: ${err.message}`);
    return c.json({ success: false, message: err.clientMessage }, 503);
  }
  if (err instanceof PrivateCardsNeedPrivateLocationError) {
    return c.json({ success: false, message: err.message, errorCode: err.errorCode });
  }
  console.error("[server] Unhandled error:", err);
  reportServerError(
    err,
    { path: c.req.path, method: c.req.method },
    c.get("userId"),
  );
  return c.json({ success: false, message: "Internal server error." }, 500);
});

startServerLoadLog();
loadPlanConfig();
startWebhookWorkers();
startDeviceOfflineAlerts();
startInventorySnapshots();
startApiUsageFlushing();
startCardMatchIndexWarmup();
startShortLinkStartupSync();
startPriceSyncFollowUps();
startUnfinishedBulkJobs();
startStatsSyncSchedule();
startPiHostMachineStatusPublisher();
setPiScanApi(localPiScanApi);
onCollectionCardsChanged(priceUnpricedCardsSoon);
onCollectionCardsChanged((orgId, cause) => {
  if (!cause.isScanSave) scheduleMarketplaceStockSync(orgId);
});

const server = serve(
  { fetch: app.fetch, port: API_PORT, hostname: getApiHost() },
  () => {
    console.log(`[server] Running on ${getApiHost()}:${API_PORT}`);
  },
);
if ("keepAliveTimeout" in server) server.keepAliveTimeout = API_KEEP_ALIVE_TIMEOUT_MS;
injectWebSocket(server);
stopServerOnTerminationSignal(server, flushApiUsage);
