import {
  EXPO_PUSH_DEVICE_NOT_REGISTERED_ERROR,
  EXPO_PUSH_MESSAGES_PER_REQUEST,
  EXPO_PUSH_REQUEST_TIMEOUT_MS,
  EXPO_PUSH_SEND_URL,
} from "../constants/push-notifications";
import type {
  ExpoPushMessage,
  ExpoPushSendOptions,
  ExpoPushSendResult,
  ExpoPushTicket,
} from "../interfaces/push-notifications";

export function chunkPushMessages<T>(messages: readonly T[], size = EXPO_PUSH_MESSAGES_PER_REQUEST): T[][] {
  const chunks: T[][] = [];
  for (let start = 0; start < messages.length; start += size) {
    chunks.push(messages.slice(start, start + size));
  }
  return chunks;
}

function expoPushHeaders(accessToken: string | undefined): Record<string, string> {
  return {
    Accept: "application/json",
    "Content-Type": "application/json",
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
  };
}

function ticketsOf(body: unknown): ExpoPushTicket[] | null {
  if (!body || typeof body !== "object") return null;
  const data = (body as { data?: unknown }).data;
  return Array.isArray(data) ? (data as ExpoPushTicket[]) : null;
}

export async function sendExpoPushMessages(
  messages: readonly ExpoPushMessage[],
  {
    fetchImpl = fetch,
    accessToken = process.env.EXPO_ACCESS_TOKEN || undefined,
  }: ExpoPushSendOptions = {},
): Promise<ExpoPushSendResult> {
  const result: ExpoPushSendResult = { sentCount: 0, unregisteredTokens: [], failedRequestCount: 0 };
  for (const batch of chunkPushMessages(messages)) {
    let tickets: ExpoPushTicket[] | null = null;
    try {
      const response = await fetchImpl(EXPO_PUSH_SEND_URL, {
        method: "POST",
        headers: expoPushHeaders(accessToken),
        body: JSON.stringify(batch),
        signal: AbortSignal.timeout(EXPO_PUSH_REQUEST_TIMEOUT_MS),
      });
      tickets = response.ok ? ticketsOf(await response.json().catch(() => null)) : null;
    } catch {
      tickets = null;
    }
    if (!tickets) {
      result.failedRequestCount += 1;
      continue;
    }
    tickets.forEach((ticket, index) => {
      const message = batch[index];
      if (!message) return;
      if (ticket.status === "ok") {
        result.sentCount += 1;
      } else if (ticket.details?.error === EXPO_PUSH_DEVICE_NOT_REGISTERED_ERROR) {
        result.unregisteredTokens.push(message.to);
      }
    });
  }
  return result;
}
