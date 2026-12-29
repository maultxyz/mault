import {
  ACTIVE_CARD_RESERVATIONS_PATH,
  APP_BOOTSTRAP_DEVICE_RESOURCES,
  PENDING_TRADE_OFFERS_PATH,
  type AppBootstrap,
  type Device,
  type Result,
} from "@magic-vault/shared";
import { Hono, type Context } from "hono";
import { sharedAuthQuery } from "../db";
import { requireAuth, requireOrg, type AppEnv } from "../middleware/auth";
import { billingRouter } from "./billing";
import { sortBinsRouter } from "./bins";
import { businessRouter } from "./business";
import { collectionsRouter } from "./collections";
import { devicesRouter } from "./devices";
import { featureFlagsRouter } from "./feature-flags";
import { orgSettingsRouter } from "./org-settings";
import { presetWorkflowsRouter } from "./preset-workflows";
import { storageLocationsRouter } from "./storage-locations";
import { tradeOffersRouter } from "./trade-offers";

const resources = new Hono<AppEnv>()
  .route("/billing", billingRouter)
  .route("/bins", sortBinsRouter)
  .route("/business", businessRouter)
  .route("/collections", collectionsRouter)
  .route("/devices", devicesRouter)
  .route("/feature-flags", featureFlagsRouter)
  .route("/org-settings", orgSettingsRouter)
  .route("/preset-workflows", presetWorkflowsRouter)
  .route("/storage-locations", storageLocationsRouter)
  .route("/trade-offers", tradeOffersRouter)
  .onError((error, c) => {
    console.error("[app-bootstrap] A section failed and is left out:", c.req.path, error);
    return c.json({ success: false }, 500);
  });

async function loadResources(
  c: Context<AppEnv>,
  paths: readonly string[],
  responses: AppBootstrap["responses"],
): Promise<void> {
  const headers = new Headers(c.req.raw.headers);
  headers.delete("If-None-Match");
  for (const path of paths) {
    const response = await resources.request(path, { headers }, c.env);
    if (response.status >= 500) throw new Error(`${path} answered ${response.status}`);
    if (response.ok) responses[path] = await response.json();
  }
}

async function loadSorterResources(c: Context<AppEnv>, responses: AppBootstrap["responses"]): Promise<void> {
  await loadResources(c, ["/feature-flags", "/org-settings", "/devices"], responses);
  const devices = (responses["/devices"] as Result<Device[]> | undefined)?.data ?? [];
  if (devices.length !== 1) return;
  await loadResources(
    c,
    APP_BOOTSTRAP_DEVICE_RESOURCES.map((resource) => `/devices/${devices[0].guid}/${resource}`),
    responses,
  );
}

export const appBootstrapRoute = new Hono<AppEnv>().get("/", requireAuth, requireOrg, async (c) => {
  const jwtClaims = c.get("jwtClaims");
  const loadInOneTransaction = async (
    load: (responses: AppBootstrap["responses"]) => Promise<void>,
  ): Promise<AppBootstrap["responses"]> => {
    const responses: AppBootstrap["responses"] = {};
    await sharedAuthQuery(jwtClaims, () => load(responses)).catch((error: unknown) =>
      console.warn("[app-bootstrap] Sections left out:", error),
    );
    return responses;
  };
  const accountResponses: AppBootstrap["responses"] = {};
  const groups = await Promise.all([
    loadInOneTransaction((responses) => loadSorterResources(c, responses)),
    loadInOneTransaction((responses) =>
      loadResources(c, ["/bins", "/preset-workflows", "/storage-locations", PENDING_TRADE_OFFERS_PATH], responses),
    ),
    loadInOneTransaction((responses) =>
      loadResources(c, ["/business/settings", "/business/intake/open", ACTIVE_CARD_RESERVATIONS_PATH], responses),
    ),
    loadResources(c, ["/billing", "/collections"], accountResponses).then(
      () => accountResponses,
      () => accountResponses,
    ),
  ]);
  const data: AppBootstrap = { orgId: c.get("orgId"), responses: Object.assign({}, ...groups) };
  return c.json({ success: true, data });
});
