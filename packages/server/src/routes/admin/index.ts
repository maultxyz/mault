import { apiUsageRoute } from "./api-usage";
import { Hono } from "hono";
import type { AppEnv } from "../../middleware/auth";
import { activeScanningRoute } from "./active-scanning";
import { cachesRoute } from "./caches";
import { cardsDumpRoute } from "./cards-dump";
import { cardsGamesRoute } from "./cards-games";
import { cardsListRoute } from "./cards-list";
import { cardsRevectorizeRoute } from "./cards-revectorize";
import { cardsSyncRoute } from "./cards-sync";
import { contentReportsRoute } from "./content-reports";
import { deletedItemsRoute } from "./deleted-items";
import { discordChannelsRoute } from "./discord-channels";
import { discordLinkedRoleRoute } from "./discord-linked-role";
import { featureHighlightsAdminRoute } from "./feature-highlights";
import { foilLabelsRoute } from "./foil-labels";
import { plansRoute } from "./plans";
import { queuesRoute } from "./queues";
import { platformStatsRoute } from "./platform-stats";
import { errorReportingTestRoute } from "./error-reporting-test";
import { scanMetricsRoute } from "./scan-metrics";
import { scanVectorizeStatsRoute } from "./scan-vectorize-stats";
import { shortLinksRoute } from "./short-links";
import { appSettingsRoute } from "./app-settings";
import { featureFlagsRoute } from "./feature-flags";
import { subscriptionSummaryRoute } from "./subscription-summary";
import { syncApiKeysRoute } from "./sync-api-keys";
import { syncCancelRoute } from "./sync-cancel";
import { syncQueueRoute } from "./sync-queue";
import { syncSourcesRoute } from "./sync-sources";
import { syncStartRoute } from "./sync-start";
import { syncStatusRoute } from "./sync-status";
import { syncWorkRoute } from "./sync-work";
import { systemSoundClipsRoute } from "./system-sound-clips";
import { unmatchedRetryRoute } from "./unmatched-retry";

const router = new Hono<AppEnv>()
  .route("/", syncStatusRoute)
  .route("/", syncSourcesRoute)
  .route("/", syncStartRoute)
  .route("/", syncWorkRoute)
  .route("/", syncCancelRoute)
  .route("/", syncQueueRoute)
  .route("/", syncApiKeysRoute)
  .route("/", cardsListRoute)
  .route("/", cardsSyncRoute)
  .route("/", cardsRevectorizeRoute)
  .route("/", cardsGamesRoute)
  .route("/", cardsDumpRoute)
  .route("/", errorReportingTestRoute)
  .route("/", cachesRoute)
  .route("/", scanMetricsRoute)
  .route("/", scanVectorizeStatsRoute)
  .route("/", activeScanningRoute)
  .route("/", plansRoute)
  .route("/", subscriptionSummaryRoute)
  .route("/", platformStatsRoute)
  .route("/", discordChannelsRoute)
  .route("/", discordLinkedRoleRoute)
  .route("/", deletedItemsRoute)
  .route("/", systemSoundClipsRoute)
  .route("/", unmatchedRetryRoute)
  .route("/", foilLabelsRoute)
  .route("/", apiUsageRoute)
  .route("/", shortLinksRoute)
  .route("/", appSettingsRoute)
  .route("/", featureFlagsRoute)
  .route("/", featureHighlightsAdminRoute)
  .route("/", contentReportsRoute)
  .route("/", queuesRoute);

export { router as adminRouter };
