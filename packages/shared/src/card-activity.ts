import type {
  CardActivity,
  CardActivityEvent,
  CardActivityPageRequest,
  CardActivityFormatters,
  CardActivityMessage,
} from "./interfaces/card-activity.interface";
import { marketplaceByKey } from "./marketplaces";

function changeMessage(
  baseKey: string,
  from: string | null,
  to: string | null,
  extraValues: Record<string, string> = {},
): CardActivityMessage {
  if (from === null && to !== null) {
    return { key: `${baseKey}Set`, values: { ...extraValues, to } };
  }
  if (from !== null && to === null) {
    return { key: `${baseKey}Cleared`, values: { ...extraValues, from } };
  }
  return { key: `${baseKey}Changed`, values: { ...extraValues, from: from ?? "", to: to ?? "" } };
}

function formattedAmount(
  amount: number | null,
  currency: string | null,
  format: CardActivityFormatters,
): string | null {
  return amount === null ? null : format.price(amount, currency);
}

export function cardActivityMessage(
  event: CardActivityEvent,
  format: CardActivityFormatters,
): CardActivityMessage {
  const from = event.previousValue;
  const to = event.nextValue;
  switch (event.type) {
    case "added":
      return event.context
        ? { key: "addedOnDevice", values: { collection: to ?? "", device: event.context } }
        : { key: "added", values: { collection: to ?? "" } };
    case "receivedInTrade":
      return event.context
        ? { key: "receivedInTradeFrom", values: { partner: event.context } }
        : { key: "receivedInTrade", values: {} };
    case "cardChanged":
      return { key: "cardChanged", values: { from: from ?? "", to: to ?? "" } };
    case "conditionChanged":
      return {
        key: "conditionChanged",
        values: {
          from: from === null ? "" : format.condition(from),
          to: to === null ? "" : format.condition(to),
        },
      };
    case "finishChanged":
      return { key: "finishChanged", values: { from: format.finish(from), to: format.finish(to) } };
    case "stampChanged":
      return { key: "stampChanged", values: { from: format.stamp(from), to: format.stamp(to) } };
    case "languageChanged":
      return changeMessage(
        "language",
        from === null ? null : format.language(from),
        to === null ? null : format.language(to),
      );
    case "movedCollection":
      return { key: "movedCollection", values: { from: from ?? "", to: to ?? "" } };
    case "locationChanged":
      if (from === null) return { key: "storedInLocation", values: { to: to ?? "" } };
      if (to === null) return { key: "removedFromLocation", values: { from } };
      return { key: "movedLocation", values: { from, to } };
    case "takenFromBin":
      return to === null
        ? { key: "takenFromSorter", values: {} }
        : { key: "takenFromBin", values: { bin: to } };
    case "rescanned":
      return to === null
        ? { key: "rescanned", values: {} }
        : { key: "rescannedIntoBin", values: { bin: to } };
    case "reviewed":
    case "shareLinkCreated":
    case "shareLinkRevoked":
      return { key: event.type, values: {} };
    case "costChanged":
      return changeMessage(
        "cost",
        formattedAmount(event.previousAmount, event.currency, format),
        formattedAmount(event.nextAmount, event.currency, format),
      );
    case "sellPriceChanged": {
      const message = changeMessage(
        "sellPrice",
        formattedAmount(event.previousAmount, event.currency, format),
        formattedAmount(event.nextAmount, event.currency, format),
        event.context ? { rule: event.context } : {},
      );
      return event.context && message.key !== "sellPriceCleared"
        ? { ...message, key: `${message.key}ByRule` }
        : message;
    }
    case "readyToListChanged":
      return { key: to === "true" ? "markedReadyToList" : "unmarkedReadyToList", values: {} };
    case "marketplaceListed":
    case "marketplaceDelisted":
      return {
        key: event.type,
        values: { marketplace: marketplaceByKey(event.context)?.name ?? event.context ?? "" },
      };
    case "reserved":
    case "reservationCollected":
    case "reservationReleased":
      return { key: event.type, values: {} };
  }
}

export function cardActivityActorMessage(event: CardActivityEvent): CardActivityMessage {
  return event.actorKind === "user" && event.actorName
    ? { key: "user", values: { name: event.actorName } }
    : { key: event.actorKind === "user" ? "unknown" : event.actorKind, values: {} };
}

export function cardActivityPage(
  events: CardActivityEvent[],
  { offset, limit }: CardActivityPageRequest,
): CardActivity {
  const end = offset + limit;
  return { events: events.slice(offset, end), nextOffset: end < events.length ? end : null };
}

export function uniqueCardActivityEvents(pages: CardActivity[]): CardActivityEvent[] {
  const seen = new Set<string>();
  return pages
    .flatMap((page) => page.events)
    .filter((event) => (seen.has(event.id) ? false : (seen.add(event.id), true)));
}
