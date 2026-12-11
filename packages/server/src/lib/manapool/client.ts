import type { ManapoolErrorCode } from "@magic-vault/shared";
import { CARD_API_USER_AGENT } from "../constants/card-search";
import {
  MANAPOOL_API_BASE_URL,
  MANAPOOL_INVENTORY_PAGE_LIMIT,
  MANAPOOL_ORDER_PAGE_LIMIT,
  MANAPOOL_ORDER_WEBHOOK_TOPIC,
  MANAPOOL_REQUEST_TIMEOUT_MS,
  MANAPOOL_REVOKED_TOKEN_ERRORS,
  MANAPOOL_SINGLE_PRODUCT_TYPE,
} from "../constants/manapool";
import type {
  ManapoolAccount,
  ManapoolInventoryListItem,
  ManapoolInventoryPage,
  ManapoolInventoryUpdateItem,
  ManapoolOrder,
  ManapoolOrderPage,
  ManapoolOrderSummary,
  ManapoolProductIdKind,
  ManapoolWebhookRegistration,
} from "../interfaces/manapool";

export class ManapoolRequestError extends Error {
  constructor(
    readonly errorCode: ManapoolErrorCode,
    readonly needsFreshAccessToken = false,
  ) {
    super(`Mana Pool request failed: ${errorCode}`);
  }
}

function bearerError(response: Response): string | null {
  return /error="([^"]+)"/.exec(response.headers.get("WWW-Authenticate") ?? "")?.[1] ?? null;
}

function requestErrorFor(response: Response): ManapoolRequestError {
  const error = bearerError(response);
  if (response.status === 401 && !MANAPOOL_REVOKED_TOKEN_ERRORS.includes(error ?? "")) {
    return new ManapoolRequestError("reconnectNeeded", true);
  }
  if (response.status === 401 || response.status === 403) return new ManapoolRequestError("reconnectNeeded");
  if (response.status === 429) return new ManapoolRequestError("rateLimited");
  return new ManapoolRequestError("unavailable");
}

async function manapoolRequest<T>(accessToken: string, method: "GET" | "POST" | "PUT" | "DELETE", path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${MANAPOOL_API_BASE_URL}${path}`, {
    method,
    headers: {
      "User-Agent": CARD_API_USER_AGENT,
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "error",
    signal: AbortSignal.timeout(MANAPOOL_REQUEST_TIMEOUT_MS),
  }).catch(() => {
    throw new ManapoolRequestError("unavailable");
  });
  if (!response.ok) throw requestErrorFor(response);
  if (response.status === 204) return undefined as T;
  return (await response.json().catch(() => {
    throw new ManapoolRequestError("unavailable");
  })) as T;
}

export function fetchManapoolAccount(accessToken: string): Promise<ManapoolAccount> {
  return manapoolRequest<ManapoolAccount>(accessToken, "GET", "/account");
}

export async function fetchManapoolSingles(accessToken: string): Promise<ManapoolInventoryListItem[]> {
  const items: ManapoolInventoryListItem[] = [];
  let cursor: string | null = null;
  do {
    const query = new URLSearchParams({
      type: MANAPOOL_SINGLE_PRODUCT_TYPE,
      limit: String(MANAPOOL_INVENTORY_PAGE_LIMIT),
    });
    if (cursor) query.set("cursor", cursor);
    const page: ManapoolInventoryPage = await manapoolRequest<ManapoolInventoryPage>(
      accessToken,
      "GET",
      `/seller/inventory?${query.toString()}`,
    );
    items.push(...page.inventory);
    cursor = page.pagination.next_cursor;
  } while (cursor);
  return items;
}

export async function sendManapoolInventory(
  accessToken: string,
  idKind: ManapoolProductIdKind,
  items: ManapoolInventoryUpdateItem[],
): Promise<void> {
  await manapoolRequest<unknown>(accessToken, "POST", `/seller/inventory/${idKind}`, items);
}

export async function fetchManapoolOrdersToShip(accessToken: string): Promise<ManapoolOrderSummary[]> {
  const orders: ManapoolOrderSummary[] = [];
  let cursor: string | null = null;
  do {
    const query = new URLSearchParams({ needs_shipping: "true", limit: String(MANAPOOL_ORDER_PAGE_LIMIT) });
    if (cursor) query.set("cursor", cursor);
    const page: ManapoolOrderPage = await manapoolRequest<ManapoolOrderPage>(
      accessToken,
      "GET",
      `/seller/orders?${query.toString()}`,
    );
    orders.push(...page.orders);
    cursor = page.pagination.next_cursor;
  } while (cursor);
  return orders;
}

export async function fetchManapoolOrder(accessToken: string, orderId: string): Promise<ManapoolOrder> {
  const { order } = await manapoolRequest<{ order: ManapoolOrder }>(
    accessToken,
    "GET",
    `/seller/orders/${encodeURIComponent(orderId)}`,
  );
  return order;
}

export function registerManapoolOrderWebhook(
  accessToken: string,
  callbackUrl: string,
): Promise<ManapoolWebhookRegistration> {
  return manapoolRequest<ManapoolWebhookRegistration>(accessToken, "PUT", "/webhooks/register", {
    topic: MANAPOOL_ORDER_WEBHOOK_TOPIC,
    callback_url: callbackUrl,
  });
}

export async function deleteManapoolWebhook(accessToken: string, webhookId: string): Promise<void> {
  await manapoolRequest<unknown>(accessToken, "DELETE", `/webhooks/${encodeURIComponent(webhookId)}`);
}
