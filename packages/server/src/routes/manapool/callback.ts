import {
  MANAPOOL_APP_CALLBACK_URL,
  MANAPOOL_CONNECT_RESULT_PARAM,
  MANAPOOL_WEB_RETURN_PATH,
  type ManapoolConnectResult,
  type ManapoolConnectReturnTarget,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import {
  MANAPOOL_WEBHOOK_EVENT_HEADER,
  MANAPOOL_WEBHOOK_MAX_BODY_BYTES,
  MANAPOOL_WEBHOOK_SIGNATURE_HEADER,
  MANAPOOL_WEBHOOK_TEST_HEADER,
  MANAPOOL_WEBHOOK_TIMESTAMP_HEADER,
  MANAPOOL_WEBHOOK_VERIFICATION_EVENT,
} from "../../lib/constants/manapool";
import { getWebUrl } from "../../lib/constants/urls";
import { UUID_PATTERN } from "../../lib/constants/validation";
import { ManapoolRequestError } from "../../lib/manapool/client";
import { completeManapoolAuthorization } from "../../lib/manapool/connect";
import { findManapoolOrderWebhook, importManapoolOrderFromWebhook } from "../../lib/manapool/order-sync";
import { isValidManapoolWebhookSignature } from "../../lib/manapool/webhook-signature";
import { manapoolOAuthConfig } from "../../lib/manapool/oauth";
import type { AppEnv } from "../../middleware/auth";

function returnUrl(returnTo: ManapoolConnectReturnTarget, result: ManapoolConnectResult): string {
  const base =
    returnTo === "app" ? MANAPOOL_APP_CALLBACK_URL : `${getWebUrl().replace(/\/+$/, "")}${MANAPOOL_WEB_RETURN_PATH}`;
  return `${base}?${new URLSearchParams({ [MANAPOOL_CONNECT_RESULT_PARAM]: result }).toString()}`;
}

function webhookOrderId(rawBody: string): string | null {
  try {
    const id = (JSON.parse(rawBody) as { order?: { id?: unknown } }).order?.id;
    return typeof id === "string" && UUID_PATTERN.test(id) ? id : null;
  } catch {
    return null;
  }
}

export const manapoolCallbackRouter = new Hono<AppEnv>()
  .post("/webhooks/:key", bodyLimit({ maxSize: MANAPOOL_WEBHOOK_MAX_BODY_BYTES }), async (c) => {
    const webhook = await findManapoolOrderWebhook(c.req.param("key"));
    if (!webhook) return c.body(null, 404);
    if (c.req.header(MANAPOOL_WEBHOOK_EVENT_HEADER) === MANAPOOL_WEBHOOK_VERIFICATION_EVENT) return c.body(null, 200);
    const rawBody = await c.req.text();
    const isSigned =
      !!webhook.secret &&
      isValidManapoolWebhookSignature({
        secret: webhook.secret,
        timestamp: c.req.header(MANAPOOL_WEBHOOK_TIMESTAMP_HEADER),
        signature: c.req.header(MANAPOOL_WEBHOOK_SIGNATURE_HEADER),
        rawBody,
        nowSeconds: Math.floor(Date.now() / 1000),
      });
    if (!isSigned) return c.body(null, 401);
    const orderId = webhookOrderId(rawBody);
    if (!orderId || c.req.header(MANAPOOL_WEBHOOK_TEST_HEADER) === "true") return c.body(null, 200);
    try {
      await importManapoolOrderFromWebhook(webhook.orgId, webhook.connectedBy, orderId);
    } catch (error) {
      if (!(error instanceof ManapoolRequestError)) throw error;
      return c.body(null, 503);
    }
    return c.body(null, 200);
  })
  .get("/callback", async (c) => {
    const config = manapoolOAuthConfig();
    if (!config) return c.redirect(returnUrl("web", "unavailable"));
    const { result, returnTo } = await completeManapoolAuthorization(config, {
      state: c.req.query("state"),
      code: c.req.query("code"),
      error: c.req.query("error"),
    });
    c.header("Cache-Control", "no-store");
    return c.redirect(returnUrl(returnTo, result));
  });
