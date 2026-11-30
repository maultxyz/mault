import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CARD_ACTIVITY_PAGE_SIZE,
  cardActivityActorMessage,
  cardActivityMessage,
  cardActivityPage,
  uniqueCardActivityEvents,
  type CardActivityFormatters,
} from "@magic-vault/shared";
import { buildCardActivityEvents } from "../src/lib/card-activity";
import type { CardActivityNames, CardActivitySources } from "../src/lib/interfaces/card-activity";

const names: CardActivityNames = {
  users: new Map([
    ["user-1", "Alex"],
    ["user-2", "Sam"],
  ]),
  collections: new Map([
    [1, "Binder"],
    [2, "Trade stock"],
  ]),
  locations: new Map([[7, "Box A"]]),
  devices: new Map([[3, "Sorter"]]),
};

const formatters: CardActivityFormatters = {
  price: (amount, currency) => `${currency} ${amount.toFixed(2)}`,
  condition: (condition) => condition,
  language: (language) => language,
  finish: (finish) => finish ?? "Non-foil",
  stamp: (stamp) => stamp ?? "None",
};

function sources(overrides: Partial<CardActivitySources> = {}): CardActivitySources {
  return {
    card: {
      id: 10,
      collectionId: 2,
      scannedAt: new Date("2026-11-02T10:00:00Z"),
      scannedByUserId: "user-2",
      scannedByDeviceId: null,
      readyToListAt: null,
      marketplaceListings: {},
    },
    stored: [],
    priceChanges: [],
    reservations: [],
    canViewCosts: true,
    ...overrides,
  };
}

test("added event uses the first scan and original collection before re-sorts and moves", () => {
  const events = buildCardActivityEvents(
    sources({
      stored: [
        {
          id: "1",
          eventType: "rescanned",
          previousValue: { scannedAt: "2026-11-01T09:00:00", userId: "user-1", deviceId: 3 },
          nextValue: 4,
          actorKind: "user",
          userId: "user-2",
          createdAt: new Date("2026-11-02T10:00:00Z"),
        },
        {
          id: "2",
          eventType: "movedCollection",
          previousValue: 1,
          nextValue: 2,
          actorKind: "user",
          userId: "user-2",
          createdAt: new Date("2026-11-03T10:00:00Z"),
        },
      ],
    }),
    names,
  );
  assert.deepEqual(
    events.map((event) => event.type),
    ["movedCollection", "rescanned", "added"],
  );
  const added = events.at(-1)!;
  assert.equal(added.occurredAt, "2026-11-01T09:00:00.000Z");
  assert.equal(added.actorName, "Alex");
  assert.deepEqual(cardActivityActorMessage(added), { key: "user", values: { name: "Alex" } });
  assert.equal(added.context, "Sorter");
  assert.equal(added.nextValue, "Binder");
  assert.deepEqual(cardActivityMessage(events[0], formatters), {
    key: "movedCollection",
    values: { from: "Binder", to: "Trade stock" },
  });
  assert.deepEqual(cardActivityMessage(events[1], formatters), {
    key: "rescannedIntoBin",
    values: { bin: "4" },
  });
});

test("cost events are hidden without cost access and sell price changes name their rule", () => {
  const events = buildCardActivityEvents(
    sources({
      canViewCosts: false,
      stored: [
        {
          id: "1",
          eventType: "costChanged",
          previousValue: { amount: null, currency: null },
          nextValue: { amount: 2, currency: "USD" },
          actorKind: "user",
          userId: "user-1",
          createdAt: new Date("2026-11-04T10:00:00Z"),
        },
      ],
      priceChanges: [
        {
          id: "5",
          previousPrice: 1.5,
          nextPrice: 2,
          currency: "USD",
          ruleName: "Rares",
          actorKind: "automatic",
          userId: null,
          createdAt: new Date("2026-11-05T10:00:00Z"),
        },
      ],
    }),
    names,
  );
  assert.deepEqual(
    events.map((event) => event.type),
    ["sellPriceChanged", "added"],
  );
  assert.deepEqual(cardActivityMessage(events[0], formatters), {
    key: "sellPriceChangedByRule",
    values: { rule: "Rares", from: "USD 1.50", to: "USD 2.00" },
  });
  assert.deepEqual(cardActivityActorMessage(events[0]), { key: "automatic", values: {} });
});

test("trade receipts replace the added event and listings without history are synthesized", () => {
  const events = buildCardActivityEvents(
    sources({
      card: {
        ...sources().card,
        readyToListAt: new Date("2026-11-06T10:00:00Z"),
        marketplaceListings: { tcgplayer: "2026-11-07T10:00:00.000Z" },
      },
      stored: [
        {
          id: "1",
          eventType: "receivedInTrade",
          previousValue: null,
          nextValue: { partner: "Jordan" },
          actorKind: "user",
          userId: "user-1",
          createdAt: new Date("2026-11-02T10:00:00Z"),
        },
        {
          id: "2",
          eventType: "locationChanged",
          previousValue: null,
          nextValue: 7,
          actorKind: "user",
          userId: "user-1",
          createdAt: new Date("2026-11-03T10:00:00Z"),
        },
      ],
    }),
    names,
  );
  assert.deepEqual(
    events.map((event) => event.type),
    ["marketplaceListed", "readyToListChanged", "locationChanged", "receivedInTrade"],
  );
  assert.deepEqual(cardActivityMessage(events[2], formatters), {
    key: "storedInLocation",
    values: { to: "Box A" },
  });
  assert.deepEqual(cardActivityMessage(events[3], formatters), {
    key: "receivedInTradeFrom",
    values: { partner: "Jordan" },
  });
});

test("activity pages hold ten entries and merged pages drop duplicates", () => {
  const events = buildCardActivityEvents(
    sources({
      stored: Array.from({ length: 12 }, (_, index) => ({
        id: String(index),
        eventType: "reviewed",
        previousValue: null,
        nextValue: null,
        actorKind: "user",
        userId: "user-1",
        createdAt: new Date(Date.UTC(2026, 10, 3, index)),
      })),
    }),
    names,
  );
  const first = cardActivityPage(events, { offset: 0, limit: CARD_ACTIVITY_PAGE_SIZE });
  const second = cardActivityPage(events, { offset: first.nextOffset!, limit: CARD_ACTIVITY_PAGE_SIZE });
  assert.equal(first.events.length, 10);
  assert.equal(first.nextOffset, 10);
  assert.equal(second.events.length, 3);
  assert.equal(second.nextOffset, null);
  const shiftedSecond = { ...second, events: [first.events[9], ...second.events] };
  assert.equal(uniqueCardActivityEvents([first, shiftedSecond]).length, 13);
});
