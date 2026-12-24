import type {
  BulkJobLabel,
  PushNotificationData,
  PushNotificationKind,
  PushNotificationLocale,
} from "@magic-vault/shared";

export type PushNotificationEvent =
  | { type: "tradeOfferReceived"; guestName: string }
  | { type: "tradeOfferCountered"; orgName: string }
  | { type: "tradeOfferDeclined"; orgName: string }
  | { type: "reservationRequested"; guestName: string; cardCount: number }
  | { type: "marketplaceSale"; orderName: string }
  | { type: "sorterAlert"; alertTitle: string; sorterName: string | null }
  | { type: "autoRepriced"; cardCount: number }
  | { type: "priceWarnings"; cardCount: number }
  | { type: "bulkJobFinished"; label: BulkJobLabel; cardCount: number }
  | { type: "bulkJobFailed"; label: BulkJobLabel };

export type PushNotificationEventType = PushNotificationEvent["type"];

export interface PushMessageTemplate {
  title: string;
  body: string;
  bodyForOne?: string;
}

export type PushMessageTable = Record<
  PushNotificationLocale,
  Record<PushNotificationEventType, PushMessageTemplate>
>;

export interface PushNotificationText {
  title: string;
  body: string;
}

export interface StoredPushDeviceRegistration {
  userId: string;
  platform: string;
  locale: string;
  kinds: string[];
}

export interface PushDeviceRecipient {
  token: string;
  userId: string;
  locale: string;
  kinds: string[];
}

export interface ExpoPushMessage {
  to: string;
  title: string;
  body: string;
  data: PushNotificationData;
  sound: "default";
  channelId: string;
}

export interface ExpoPushTicket {
  status: "ok" | "error";
  id?: string;
  message?: string;
  details?: { error?: string };
}

export interface ExpoPushSendOptions {
  fetchImpl?: typeof fetch;
  accessToken?: string;
}

export interface ExpoPushSendResult {
  sentCount: number;
  unregisteredTokens: string[];
  failedRequestCount: number;
}

export interface PushNotificationDelivery {
  kind: PushNotificationKind;
  event: PushNotificationEvent;
  data: PushNotificationData;
}

export type PushRecipientCheck = (userId: string) => Promise<boolean>;
