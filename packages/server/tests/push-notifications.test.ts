import assert from "node:assert/strict";
import { test } from "node:test";
import {
  PUSH_NOTIFICATION_KINDS,
  PUSH_NOTIFICATION_LOCALES,
  pushDeviceRegistrationSchema,
} from "@magic-vault/shared";
import {
  EXPO_PUSH_MESSAGES_PER_REQUEST,
  EXPO_PUSH_SEND_URL,
  PUSH_NOTIFICATION_MESSAGES,
} from "../src/lib/constants/push-notifications";
import type {
  ExpoPushMessage,
  PushDeviceRecipient,
} from "../src/lib/interfaces/push-notifications";
import { chunkPushMessages, sendExpoPushMessages } from "../src/lib/push-notifications/expo-push";
import {
  buildPushNotificationText,
  isUnchangedPushDeviceRegistration,
  toPushNotificationKinds,
  toPushNotificationLocale,
} from "../src/lib/push-notifications/messages";
import { selectPushRecipients } from "../src/lib/push-notifications/recipients";

function message(token: string): ExpoPushMessage {
  return {
    to: token,
    title: "Title",
    body: "Body",
    data: { kind: "sorterAlerts", orgId: "org-1", path: "/machines" },
    sound: "default",
    channelId: "alerts",
  };
}

function device(token: string, userId: string, kinds: string[]): PushDeviceRecipient {
  return { token, userId, locale: "en", kinds };
}

test("every locale has the same push message types", () => {
  const englishTypes = Object.keys(PUSH_NOTIFICATION_MESSAGES.en).sort();
  for (const locale of PUSH_NOTIFICATION_LOCALES) {
    assert.deepEqual(Object.keys(PUSH_NOTIFICATION_MESSAGES[locale]).sort(), englishTypes);
  }
});

test("push messages never contain em dashes", () => {
  assert.equal(JSON.stringify(PUSH_NOTIFICATION_MESSAGES).includes("—"), false);
});

test("builds localized push text with placeholders filled in", () => {
  assert.deepEqual(buildPushNotificationText({ type: "tradeOfferReceived", guestName: "Sam" }, "en"), {
    title: "New trade offer",
    body: "Sam sent you a trade offer.",
  });
  assert.deepEqual(buildPushNotificationText({ type: "tradeOfferDeclined", orgName: "Card Shop" }, "de"), {
    title: "Tauschangebot abgelehnt",
    body: "Card Shop hat dein Tauschangebot abgelehnt.",
  });
  assert.equal(
    buildPushNotificationText({ type: "reservationRequested", guestName: "Ana", cardCount: 3 }, "fr").body,
    "Ana a réservé 3 cartes.",
  );
  assert.equal(
    buildPushNotificationText({ type: "reservationRequested", guestName: "Ana", cardCount: 1 }, "en").body,
    "Ana reserved 1 card.",
  );
});

test("automatic repricing text counts the changed prices", () => {
  assert.deepEqual(buildPushNotificationText({ type: "autoRepriced", cardCount: 42 }, "en"), {
    title: "Prices updated",
    body: "Automatic repricing changed 42 sell prices.",
  });
  assert.equal(
    buildPushNotificationText({ type: "autoRepriced", cardCount: 1 }, "de").body,
    "Die automatische Neubepreisung hat 1 Verkaufspreis geändert.",
  );
});

test("background task text names the task and counts its cards", () => {
  assert.deepEqual(buildPushNotificationText({ type: "bulkJobFinished", label: "reprice", cardCount: 1200 }, "en"), {
    title: "Background task finished",
    body: "Repricing: 1200 cards.",
  });
  assert.equal(
    buildPushNotificationText({ type: "bulkJobFailed", label: "csvImport" }, "fr").body,
    "Importation de cartes : interrompu avant la fin. Ouvrez Mault pour réessayer.",
  );
});

test("sorter alert text names the sorter when there is one", () => {
  assert.equal(
    buildPushNotificationText({ type: "sorterAlert", alertTitle: "Sorter Offline", sorterName: "Bench" }, "en").body,
    "Bench: Sorter Offline",
  );
  assert.equal(
    buildPushNotificationText({ type: "sorterAlert", alertTitle: "Sorter Offline", sorterName: null }, "en").body,
    "Sorter Offline",
  );
});

test("placeholder text from guests is never expanded again", () => {
  assert.equal(
    buildPushNotificationText({ type: "tradeOfferReceived", guestName: "{orgName}" }, "en").body,
    "{orgName} sent you a trade offer.",
  );
});

test("unknown locales fall back to English and unknown kinds are dropped", () => {
  assert.equal(toPushNotificationLocale("es"), "en");
  assert.equal(toPushNotificationLocale("fr"), "fr");
  assert.deepEqual(toPushNotificationKinds(["sorterAlerts", "unknown", "tradeOffers"]), [
    "tradeOffers",
    "sorterAlerts",
  ]);
});

test("registration schema accepts only known kinds, platforms and locales", () => {
  const valid = { token: "ExponentPushToken[abc]", platform: "ios", locale: "de", kinds: [...PUSH_NOTIFICATION_KINDS] };
  assert.equal(pushDeviceRegistrationSchema.safeParse(valid).success, true);
  assert.equal(pushDeviceRegistrationSchema.safeParse({ ...valid, kinds: ["everything"] }).success, false);
  assert.equal(pushDeviceRegistrationSchema.safeParse({ ...valid, platform: "web" }).success, false);
  assert.equal(pushDeviceRegistrationSchema.safeParse({ ...valid, locale: "es" }).success, false);
  assert.equal(pushDeviceRegistrationSchema.safeParse({ ...valid, token: "" }).success, false);
});

test("recipients need the kind switched on and pass the access check once per user", async () => {
  const checkedUserIds: string[] = [];
  const recipients = await selectPushRecipients(
    [
      device("a1", "alice", ["tradeOffers"]),
      device("a2", "alice", ["tradeOffers", "sorterAlerts"]),
      device("b1", "bob", ["sorterAlerts"]),
      device("c1", "carol", ["tradeOffers"]),
    ],
    "tradeOffers",
    async (userId) => {
      checkedUserIds.push(userId);
      return userId !== "carol";
    },
  );
  assert.deepEqual(
    recipients.map((recipient) => recipient.token),
    ["a1", "a2"],
  );
  assert.deepEqual(checkedUserIds.sort(), ["alice", "carol"]);
});

test("push messages are sent in batches of at most 100", () => {
  const chunks = chunkPushMessages(Array.from({ length: 250 }, (_, index) => index));
  assert.deepEqual(
    chunks.map((chunk) => chunk.length),
    [EXPO_PUSH_MESSAGES_PER_REQUEST, EXPO_PUSH_MESSAGES_PER_REQUEST, 50],
  );
});

test("sending batches requests, uses the access token and collects unregistered devices", async () => {
  const requests: { url: string; init: RequestInit }[] = [];
  const fetchImpl = (async (url: string, init: RequestInit) => {
    requests.push({ url, init });
    const batch = JSON.parse(String(init.body)) as ExpoPushMessage[];
    return new Response(
      JSON.stringify({
        data: batch.map((sent) =>
          sent.to.endsWith("gone")
            ? { status: "error", message: "not registered", details: { error: "DeviceNotRegistered" } }
            : sent.to.endsWith("limit")
              ? { status: "error", message: "too many", details: { error: "MessageRateExceeded" } }
              : { status: "ok", id: "ticket" },
        ),
      }),
      { status: 200 },
    );
  }) as typeof fetch;
  const messages = [
    ...Array.from({ length: 150 }, (_, index) => message(`token-${index}`)),
    message("token-gone"),
    message("token-limit"),
  ];
  const result = await sendExpoPushMessages(messages, { fetchImpl, accessToken: "secret" });
  assert.equal(requests.length, 2);
  assert.equal(requests[0]!.url, EXPO_PUSH_SEND_URL);
  assert.equal((requests[0]!.init.headers as Record<string, string>).Authorization, "Bearer secret");
  assert.equal(JSON.parse(String(requests[0]!.init.body)).length, 100);
  assert.equal(JSON.parse(String(requests[1]!.init.body)).length, 52);
  assert.deepEqual(result, { sentCount: 150, unregisteredTokens: ["token-gone"], failedRequestCount: 0 });
});

test("sending without an access token sends no authorization header", async () => {
  let headers: Record<string, string> = {};
  const fetchImpl = (async (_url: string, init: RequestInit) => {
    headers = init.headers as Record<string, string>;
    return new Response(JSON.stringify({ data: [{ status: "ok" }] }), { status: 200 });
  }) as typeof fetch;
  await sendExpoPushMessages([message("token")], { fetchImpl, accessToken: undefined });
  assert.equal("Authorization" in headers, false);
});

test("a failed batch is counted and never stops the next one", async () => {
  let calls = 0;
  const fetchImpl = (async (_url: string, init: RequestInit) => {
    calls += 1;
    if (calls === 1) return new Response("oops", { status: 500 });
    const batch = JSON.parse(String(init.body)) as ExpoPushMessage[];
    return new Response(JSON.stringify({ data: batch.map(() => ({ status: "ok" })) }), { status: 200 });
  }) as typeof fetch;
  const result = await sendExpoPushMessages(
    Array.from({ length: 101 }, (_, index) => message(`token-${index}`)),
    { fetchImpl },
  );
  assert.deepEqual(result, { sentCount: 1, unregisteredTokens: [], failedRequestCount: 1 });
});

test("a repeated push device registration is recognised as unchanged", () => {
  const stored = { userId: "user-1", platform: "ios", locale: "en", kinds: ["sorterAlerts", "tradeOffers"] };
  const registration = {
    token: "token",
    platform: "ios",
    locale: "en",
    kinds: ["tradeOffers", "sorterAlerts"],
  } as const;
  assert.equal(isUnchangedPushDeviceRegistration(stored, "user-1", { ...registration, kinds: [...registration.kinds] }), true);
  assert.equal(isUnchangedPushDeviceRegistration(undefined, "user-1", { ...registration, kinds: [...registration.kinds] }), false);
  assert.equal(isUnchangedPushDeviceRegistration(stored, "user-2", { ...registration, kinds: [...registration.kinds] }), false);
  assert.equal(
    isUnchangedPushDeviceRegistration(stored, "user-1", { ...registration, locale: "de", kinds: [...registration.kinds] }),
    false,
  );
  assert.equal(
    isUnchangedPushDeviceRegistration(stored, "user-1", { ...registration, kinds: ["sorterAlerts"] }),
    false,
  );
  assert.equal(
    isUnchangedPushDeviceRegistration({ ...stored, kinds: ["sorterAlerts", "retiredKind"] }, "user-1", {
      ...registration,
      kinds: ["sorterAlerts"],
    }),
    false,
  );
});
