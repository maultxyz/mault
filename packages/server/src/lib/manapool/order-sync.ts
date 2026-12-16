import { randomBytes } from "node:crypto";
import { MANAPOOL_MARKETPLACE_KEY, ORDERS_CHANGED_EVENT, type ManapoolErrorCode } from "@magic-vault/shared";
import { eq, sql } from "drizzle-orm";
import { db } from "../../db";
import { manapoolConnections } from "../../db/schema";
import { isPlatformStaff } from "../../middleware/auth";
import { automaticAuditRecorder } from "../audit/audit-log";
import { MANAPOOL_ORDER_WEBHOOK_PATH, MANAPOOL_ORDERS_SCOPE } from "../constants/manapool";
import { getPublicApiBaseUrl } from "../constants/urls";
import type { ManapoolOrder } from "../interfaces/manapool";
import { recordMarketplaceActivity } from "../marketplace-sync/org-marketplaces";
import { scheduleMarketplaceStockSync } from "../marketplace-sync/stock-sync";
import { emitToOrg } from "../session-stream";
import { isManapoolAvailableFor } from "./availability";
import {
  deleteManapoolWebhook,
  fetchManapoolOrder,
  fetchManapoolOrdersToShip,
  ManapoolRequestError,
  registerManapoolOrderWebhook,
} from "./client";
import { withManapoolAccessToken } from "./connection";
import { checkManapoolListingsAutomatically } from "./listing-check";
import { createManapoolOrderPick, importedManapoolOrderIds } from "./orders";
import { notifyMarketplaceSales } from "../push-notifications/notify";

export function hasManapoolOrdersScope(scopes: string): boolean {
  return scopes.split(" ").includes(MANAPOOL_ORDERS_SCOPE);
}

export function manapoolOrderWebhookUrl(webhookKey: string): string {
  return `${getPublicApiBaseUrl()}${MANAPOOL_ORDER_WEBHOOK_PATH}/${webhookKey}`;
}

async function loadOrderWebhook(orgId: string) {
  const [row] = await db
    .select({ webhookId: manapoolConnections.orderWebhookId })
    .from(manapoolConnections)
    .where(eq(manapoolConnections.orgId, orgId))
    .limit(1);
  return row ?? null;
}

export async function removeManapoolOrderWebhook(orgId: string): Promise<void> {
  const row = await loadOrderWebhook(orgId);
  if (!row?.webhookId) return;
  const webhookId = row.webhookId;
  await withManapoolAccessToken(orgId, (accessToken) => deleteManapoolWebhook(accessToken, webhookId)).catch(
    (error: unknown) => {
      if (!(error instanceof ManapoolRequestError)) throw error;
    },
  );
  await db
    .update(manapoolConnections)
    .set({ orderWebhookKey: null, orderWebhookId: null, orderWebhookSecret: null })
    .where(eq(manapoolConnections.orgId, orgId));
}

export async function startManapoolOrderWebhook(orgId: string): Promise<boolean> {
  await removeManapoolOrderWebhook(orgId);
  const webhookKey = randomBytes(32).toString("base64url");
  await db
    .update(manapoolConnections)
    .set({ orderWebhookKey: webhookKey, orderWebhookId: null, orderWebhookSecret: null })
    .where(eq(manapoolConnections.orgId, orgId));
  try {
    const webhook = await withManapoolAccessToken(orgId, (accessToken) =>
      registerManapoolOrderWebhook(accessToken, manapoolOrderWebhookUrl(webhookKey)),
    );
    await db
      .update(manapoolConnections)
      .set({ orderWebhookId: webhook.id, orderWebhookSecret: webhook.secret })
      .where(eq(manapoolConnections.orgId, orgId));
    return true;
  } catch (error) {
    if (!(error instanceof ManapoolRequestError)) throw error;
    await db
      .update(manapoolConnections)
      .set({ orderWebhookKey: null })
      .where(eq(manapoolConnections.orgId, orgId));
    return false;
  }
}

export function loadNewManapoolOrders(orgId: string, orderIds: string[] | null): Promise<ManapoolOrder[]> {
  return withManapoolAccessToken(orgId, async (accessToken) => {
    const ids = orderIds ?? (await fetchManapoolOrdersToShip(accessToken)).map((order) => order.id);
    const imported = await importedManapoolOrderIds(db, orgId, ids);
    const orders: ManapoolOrder[] = [];
    for (const id of ids) {
      if (!imported.has(id)) orders.push(await fetchManapoolOrder(accessToken, id));
    }
    return orders;
  });
}

export async function recordManapoolOrderImport(
  orgId: string,
  importedOrderCount: number,
  errorCode: ManapoolErrorCode | null,
): Promise<void> {
  await db
    .update(manapoolConnections)
    .set({
      lastErrorCode: errorCode,
      importedOrderCount: sql`${manapoolConnections.importedOrderCount} + ${importedOrderCount}`,
      ...(importedOrderCount > 0 ? { lastOrderImportedAt: new Date() } : {}),
    })
    .where(eq(manapoolConnections.orgId, orgId));
  await recordMarketplaceActivity(db, orgId, MANAPOOL_MARKETPLACE_KEY, "orderImport", errorCode);
  if (importedOrderCount === 0) return;
  emitToOrg(orgId, ORDERS_CHANGED_EVENT, {});
  scheduleMarketplaceStockSync(orgId);
}

export async function findManapoolOrderWebhook(webhookKey: string) {
  const [row] = await db
    .select({
      orgId: manapoolConnections.orgId,
      connectedBy: manapoolConnections.connectedBy,
      secret: manapoolConnections.orderWebhookSecret,
    })
    .from(manapoolConnections)
    .where(eq(manapoolConnections.orderWebhookKey, webhookKey))
    .limit(1);
  return row ?? null;
}

export async function importManapoolOrderFromWebhook(
  orgId: string,
  connectedBy: string,
  orderId: string,
): Promise<void> {
  if (!(await isManapoolAvailableFor(orgId, await isPlatformStaff(connectedBy)))) return;
  const orders = await loadNewManapoolOrders(orgId, [orderId]);
  const createdPicks = await db.transaction(async (tx) => {
    const audit = automaticAuditRecorder(tx, orgId);
    const picks: { guid: string; name: string }[] = [];
    for (const order of orders) {
      const pick = await createManapoolOrderPick(tx, audit, orgId, null, order);
      if (pick) picks.push(pick);
    }
    return picks;
  });
  notifyMarketplaceSales(orgId, createdPicks);
  await recordManapoolOrderImport(orgId, createdPicks.length, null);
  await checkManapoolListingsAutomatically(orgId).catch((error: unknown) => {
    if (!(error instanceof ManapoolRequestError)) throw error;
  });
}

export async function canImportManapoolOrders(orgId: string): Promise<boolean> {
  const [row] = await db
    .select({ scopes: manapoolConnections.scopes })
    .from(manapoolConnections)
    .where(eq(manapoolConnections.orgId, orgId))
    .limit(1);
  return !!row && hasManapoolOrdersScope(row.scopes);
}
