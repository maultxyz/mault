import { Hono } from "hono";
import type { AppEnv } from "../../middleware/auth";
import { accuracyRoute } from "./accuracy";
import { activityRoute } from "./activity";
import { autoRepriceAlertRoute } from "./auto-reprice-alert";
import { employeeTitlesRoute } from "./employee-titles";
import { fleetRoute } from "./fleet";
import { buysRoute } from "./buys";
import { intakeRoute } from "./intake";
import { listedCardsRoute } from "./listed-cards";
import { marketplacePriceUpdatesRoute } from "./marketplace-price-updates";
import { marketplacesRoute } from "./marketplaces";
import { ordersRoute } from "./orders";
import { overviewRoute } from "./overview";
import { cardPricingRoute } from "./card-pricing";
import { pickRunsRoute } from "./pick-runs";
import { priceLabelsRoute } from "./price-labels";
import { pricingRulesRoute } from "./pricing-rules";
import { priceChangesRoute } from "./price-changes";
import { priceWarningsRoute } from "./price-warnings";
import { pricingPipelineRoute } from "./pricing-pipeline";
import { readyToListRoute } from "./ready-to-list";
import { repriceRoute } from "./reprice";
import { reportsRoute } from "./reports";
import { reservationsRoute } from "./reservations";
import { businessSettingsRoute } from "./settings";
import { shopCatalogsRoute } from "./shop-catalogs";

const router = new Hono<AppEnv>()
  .route("/", businessSettingsRoute)
  .route("/", employeeTitlesRoute)
  .route("/", buysRoute)
  .route("/", intakeRoute)
  .route("/", ordersRoute)
  .route("/", overviewRoute)
  .route("/", listedCardsRoute)
  .route("/", readyToListRoute)
  .route("/", marketplacePriceUpdatesRoute)
  .route("/", marketplacesRoute)
  .route("/", cardPricingRoute)
  .route("/", pickRunsRoute)
  .route("/", priceLabelsRoute)
  .route("/", repriceRoute)
  .route("/", pricingRulesRoute)
  .route("/", reportsRoute)
  .route("/", activityRoute)
  .route("/", priceChangesRoute)
  .route("/", priceWarningsRoute)
  .route("/", pricingPipelineRoute)
  .route("/", autoRepriceAlertRoute)
  .route("/", accuracyRoute)
  .route("/", fleetRoute)
  .route("/", shopCatalogsRoute)
  .route("/", reservationsRoute);

export { router as businessRouter };
