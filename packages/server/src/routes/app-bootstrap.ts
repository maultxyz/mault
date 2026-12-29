import {
  ACTIVE_CARD_RESERVATIONS_PATH,
  APP_BOOTSTRAP_DEVICE_RESOURCES,
  PENDING_TRADE_OFFERS_PATH,
  type Device,
  type Result,
} from "@magic-vault/shared";
import { Hono, type Context } from "hono";
import { sharedAuthQuery } from "../db";
import { INHERITED_AUTH } from "../lib/constants/inherited-auth";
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
  responses: Map<string, string>,
): Promise<void> {
  const headers = new Headers(c.req.raw.headers);
  headers.delete("If-None-Match");
  const env: AppEnv["Bindings"] = {
    ...c.env,
    [INHERITED_AUTH]: {
      jwtClaims: c.get("jwtClaims"),
      userId: c.get("userId"),
      userRole: c.get("userRole"),
      orgId: c.get("orgId"),
      orgRole: c.get("orgRole"),
      impersonatedBy: c.get("impersonatedBy"),
    },
  };
  for (const path of paths) {
    const response = await resources.request(path, { headers }, env);
    if (response.status >= 500) throw new Error(`${path} answered ${response.status}`);
    if (response.ok) responses.set(path, await response.text());
  }
}

async function loadSorterResources(c: Context<AppEnv>, responses: Map<string, string>): Promise<void> {
  await loadResources(c, ["/feature-flags", "/org-settings", "/devices"], responses);
  const devices = (JSON.parse(responses.get("/devices") ?? "{}") as Partial<Result<Device[]>>).data ?? [];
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
    load: (responses: Map<string, string>) => Promise<void>,
  ): Promise<Map<string, string>> => {
    const responses = new Map<string, string>();
    await sharedAuthQuery(jwtClaims, () => load(responses)).catch((error: unknown) =>
      console.warn("[app-bootstrap] Sections left out:", error),
    );
    return responses;
  };
  const loadThroughCaches = async (paths: readonly string[]): Promise<Map<string, string>> => {
    const responses = new Map<string, string>();
    await loadResources(c, paths, responses).catch((error: unknown) =>
      console.warn("[app-bootstrap] Sections left out:", error),
    );
    return responses;
  };
  const groups = await Promise.all([
    loadInOneTransaction((responses) => loadSorterResources(c, responses)),
    loadThroughCaches(["/bins", "/preset-workflows", "/storage-locations", PENDING_TRADE_OFFERS_PATH]),
    loadInOneTransaction((responses) =>
      loadResources(c, ["/business/settings", "/business/intake/open", ACTIVE_CARD_RESERVATIONS_PATH], responses),
    ),
    loadThroughCaches(["/billing", "/collections"]),
  ]);
  const responsesJson = groups
    .flatMap((responses) => [...responses])
    .map(([path, json]) => `${JSON.stringify(path)}:${json}`)
    .join(",");
  return c.body(
    `{"success":true,"data":{"orgId":${JSON.stringify(c.get("orgId"))},"responses":{${responsesJson}}}}`,
    200,
    { "Content-Type": "application/json" },
  );
});
