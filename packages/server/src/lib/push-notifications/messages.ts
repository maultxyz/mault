import {
  PUSH_NOTIFICATION_KINDS,
  PUSH_NOTIFICATION_LOCALES,
  type PushDeviceRegistration,
  type PushNotificationKind,
  type PushNotificationLocale,
} from "@magic-vault/shared";
import { BULK_JOB_PUSH_TASKS, PUSH_NOTIFICATION_MESSAGES } from "../constants/push-notifications";
import type {
  PushNotificationEvent,
  PushNotificationText,
  StoredPushDeviceRegistration,
} from "../interfaces/push-notifications";

export function toPushNotificationLocale(value: string): PushNotificationLocale {
  return PUSH_NOTIFICATION_LOCALES.find((locale) => locale === value) ?? "en";
}

export function toPushNotificationKinds(values: readonly string[]): PushNotificationKind[] {
  return PUSH_NOTIFICATION_KINDS.filter((kind) => values.includes(kind));
}

export function isUnchangedPushDeviceRegistration(
  stored: StoredPushDeviceRegistration | undefined,
  userId: string,
  registration: PushDeviceRegistration,
): boolean {
  if (!stored || stored.userId !== userId) return false;
  const requestedKinds = toPushNotificationKinds(registration.kinds);
  const storedKinds = toPushNotificationKinds(stored.kinds);
  return (
    stored.platform === registration.platform &&
    stored.locale === registration.locale &&
    storedKinds.length === stored.kinds.length &&
    storedKinds.length === requestedKinds.length &&
    storedKinds.every((kind, index) => kind === requestedKinds[index])
  );
}

function eventPlaceholders(
  event: PushNotificationEvent,
  locale: PushNotificationLocale,
): Record<string, string> {
  switch (event.type) {
    case "tradeOfferReceived":
      return { guestName: event.guestName };
    case "tradeOfferCountered":
    case "tradeOfferDeclined":
      return { orgName: event.orgName };
    case "reservationRequested":
      return { guestName: event.guestName, cardCount: String(event.cardCount) };
    case "marketplaceSale":
      return { orderName: event.orderName };
    case "sorterAlert":
      return {
        details: event.sorterName ? `${event.sorterName}: ${event.alertTitle}` : event.alertTitle,
      };
    case "autoRepriced":
    case "priceWarnings":
      return { cardCount: String(event.cardCount) };
    case "bulkJobFinished":
      return { task: BULK_JOB_PUSH_TASKS[locale][event.label], cardCount: String(event.cardCount) };
    case "bulkJobFailed":
      return { task: BULK_JOB_PUSH_TASKS[locale][event.label] };
  }
}

function fillTemplate(template: string, placeholders: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => placeholders[key] ?? match);
}

export function buildPushNotificationText(
  event: PushNotificationEvent,
  locale: string,
): PushNotificationText {
  const textLocale = toPushNotificationLocale(locale);
  const template = PUSH_NOTIFICATION_MESSAGES[textLocale][event.type];
  const body =
    "cardCount" in event && event.cardCount === 1 && template.bodyForOne
      ? template.bodyForOne
      : template.body;
  return {
    title: template.title,
    body: fillTemplate(body, eventPlaceholders(event, textLocale)),
  };
}
