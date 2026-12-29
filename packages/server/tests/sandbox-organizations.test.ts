import type { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { getTableColumns, getTableName, is, sql } from "drizzle-orm";
import { PgTable, type PgColumn } from "drizzle-orm/pg-core";
import type { Transaction } from "../src/db";
import * as schema from "../src/db/schema";
import { ORG_TABLES_LEFT_OUT_OF_SANDBOXES } from "../src/lib/constants/sandbox-organizations";
import type { BulkJobRow, SandboxCopyJobPlan, SandboxDeleteJobPlan } from "../src/lib/interfaces/bulk-jobs";
import type { SandboxCopyItem } from "../src/lib/interfaces/sandbox-organizations";
import { createSchemaDatabase } from "./fixtures/schema-database";

process.env.DATABASE_URL ??= "postgres://user:password@localhost:1/unused";

const SOURCE = "11111111-1111-4111-8111-111111111111";
const SANDBOX = "22222222-2222-4222-8222-222222222222";
const CARD_GUID = "aaaaaaaa-0000-4000-8000-000000000001";
const SOLD_GUID = "aaaaaaaa-0000-4000-8000-000000000002";
const COLLECTION_GUID = "aaaaaaaa-0000-4000-8000-000000000003";
const PRESET_GUID = "aaaaaaaa-0000-4000-8000-000000000004";
const STEP_GUID = "aaaaaaaa-0000-4000-8000-000000000005";
const REQUEST_GUID = "aaaaaaaa-0000-4000-8000-000000000006";
const CATALOG_CARD_ID = "bbbbbbbb-0000-4000-8000-000000000001";
const PHOTO_KEY = `orgs/${SOURCE}/collections/${COLLECTION_GUID}/cards/${CARD_GUID}.jpg`;
const FIRST_ID = 500;

const TABLES_CLEARED_BY_FOREIGN_KEYS = ["held_card_prices"];

const orgTables = Object.values(schema)
  .filter((value): value is PgTable => is(value, PgTable))
  .filter((table) => Object.values(getTableColumns(table)).some((column) => column.name === "org_id"));

const EXPLICIT_VALUES: Record<string, Record<string, unknown>> = {
  org_billing: {
    stripeCustomerId: "cus_secret",
    stripeSubscriptionId: "sub_secret",
    stripePriceId: "price_business",
    plan: "business",
    status: "active",
  },
  collections: { guid: COLLECTION_GUID, isDeleted: false, matchLanguages: ["en"] },
  bin_sets: {
    guid: PRESET_GUID,
    fillStorageLocationIds: [FIRST_ID],
    fillStorageLocationBins: { [FIRST_ID]: [1, 2] },
  },
  bins: { binSet: FIRST_ID, claimedStorageLocationId: FIRST_ID, emptyIntoCollectionId: FIRST_ID },
  preset_workflows: { activeStepGuid: STEP_GUID },
  preset_workflow_steps: { guid: STEP_GUID, workflowId: FIRST_ID, presetGuid: PRESET_GUID },
  collection_cards: {
    guid: CARD_GUID,
    cardId: CATALOG_CARD_ID,
    card: { id: CATALOG_CARD_ID, name: "Island", lang: "en" },
    collectionId: FIRST_ID,
    locationId: FIRST_ID,
    scannedByDeviceId: FIRST_ID,
    intakeLotId: FIRST_ID,
    capturedImageKey: PHOTO_KEY,
    capturedBackImageKey: null,
    marketplaceListings: { tcgplayer: "2026-01-01" },
  },
  unmatched_cards: { collectionId: FIRST_ID, scannedByDeviceId: FIRST_ID },
  sound_clips: { storageKey: `orgs/${SOURCE}/sounds/clip.mp3` },
  led_rules: { soundClipId: FIRST_ID },
  sound_rules: { clipId: 1 },
  notification_rules: { isEnabled: true },
  intake_lots: { collectionId: FIRST_ID, destinationLocationId: FIRST_ID },
  collection_value_snapshots: { collectionGuid: COLLECTION_GUID },
  shop_catalogs: { collectionIds: [FIRST_ID], storageLocationIds: [FIRST_ID] },
  org_profiles: {
    showcaseCollectionCardIds: [FIRST_ID, 999],
    shopCatalogIds: [FIRST_ID],
    domainShopCatalogId: FIRST_ID,
    isPublished: true,
  },
  org_settings: {
    domainShopCatalogId: FIRST_ID,
    leaderboardOptIn: true,
    discordNotifyOnScan: true,
    sellConfig: { rules: [{ id: "rule-1", match: { collectionGuids: [COLLECTION_GUID] } }, { id: "rule-2" }] },
    employeeTitles: { titles: [{ guid: "title", name: "Buyer" }], titleGuidByUserId: { "user-9": "title" } },
  },
  fulfilment_orders: {
    lines: [
      { name: "Island", quantity: 1, allocations: [CARD_GUID], picked: [CARD_GUID] },
      { name: "Swamp", quantity: 1 },
    ],
  },
  trade_offers: {
    collectionId: FIRST_ID,
    storageLocationId: FIRST_ID,
    shopCatalogId: FIRST_ID,
    fulfilmentOrderId: FIRST_ID,
    wantedCards: [{ scanId: CARD_GUID, name: "Island" }],
    counterWantedCards: null,
    offeredCards: [{ cardId: CATALOG_CARD_ID, name: "Forest" }],
    remainingPickScanIds: [CARD_GUID, SOLD_GUID],
  },
  card_sales: { orderId: FIRST_ID, intakeLotId: FIRST_ID, scanId: SOLD_GUID },
  accuracy_checks: { collectionId: FIRST_ID, intakeLotId: FIRST_ID, samples: [{ scanId: CARD_GUID, result: null }] },
  card_price_watches: { collectionCardId: FIRST_ID },
  held_card_prices: { collectionCardId: FIRST_ID },
  card_reservations: {
    shopCatalogId: FIRST_ID,
    collectionCardId: FIRST_ID,
    fulfilmentOrderId: FIRST_ID,
    requestGuid: REQUEST_GUID,
  },
  device_alerts: { deviceId: FIRST_ID },
  foil_lighting_calibration_cards: { deviceId: FIRST_ID },
  bin_routes: { deviceId: FIRST_ID },
  bin_heights: { deviceId: FIRST_ID },
  module_configs: { deviceId: FIRST_ID },
  feeder_configs: { deviceId: FIRST_ID },
};

function filledValue(table: PgTable, key: string, column: PgColumn): unknown {
  if (key === "orgId") return SOURCE;
  if (key === "id") return FIRST_ID;
  if (key === "gameId") return 1;
  switch (column.columnType) {
    case "PgText":
      return `${getTableName(table)}.${key}`;
    case "PgUUID":
      return undefined;
    case "PgInteger":
    case "PgSmallInt":
      return 3;
    case "PgDoublePrecision":
      return 1.5;
    case "PgBoolean":
      return key !== "isDeleted";
    case "PgTimestamp":
      return new Date("2026-01-02T03:04:05.678Z");
    case "PgDateString":
      return "2026-01-02";
    case "PgJsonb":
      return { kept: true };
    case "PgArray":
      return [];
    default:
      return undefined;
  }
}

let client: PGlite;
let tx: Transaction;
let items: SandboxCopyItem[];
let sourceBefore: Map<string, unknown[]>;

async function rowsOf(orgId: string): Promise<Map<string, Record<string, unknown>[]>> {
  const rows = new Map<string, Record<string, unknown>[]>();
  for (const table of orgTables) {
    const result = await client.query<{ row: Record<string, unknown> }>(
      `SELECT to_jsonb(t) AS row FROM "${getTableName(table)}" t WHERE org_id = $1 ORDER BY to_jsonb(t)::text`,
      [orgId],
    );
    rows.set(getTableName(table), result.rows.map(({ row }) => row));
  }
  return rows;
}

before(async () => {
  ({ client, tx } = await createSchemaDatabase([...orgTables, schema.platformFeatureFlags, schema.games, schema.collectionCardStatsDirty, schema.scanStats, schema.contentReports]));
  await client.exec(
    `CREATE SCHEMA neon_auth;
     CREATE TABLE neon_auth.organization (id text);
     CREATE TABLE own_auth_organisations (id text);
     INSERT INTO sound_clips (id, name, content_type, size_bytes, org_id) VALUES (1, 'Built in', 'audio/mpeg', 1, NULL);
     INSERT INTO platform_feature_flags (key, rollout, organization_ids) VALUES ('a', 'organizations', '{${SOURCE}}'), ('b', 'organizations', '{other}');`,
  );
  for (const table of orgTables) {
    const name = getTableName(table);
    if (ORG_TABLES_LEFT_OUT_OF_SANDBOXES.includes(name)) continue;
    const values = Object.fromEntries(
      Object.entries(getTableColumns(table))
        .filter(([, column]) => column.generated === undefined)
        .map(([key, column]) => [key, filledValue(table, key, column)]),
    );
    await tx.insert(table).values({ ...values, ...EXPLICIT_VALUES[name] } as never);
  }
  const sequences = await client.query<{ name: string }>(
    "SELECT quote_ident(sequencename) AS name FROM pg_sequences WHERE schemaname = 'public'",
  );
  for (const { name } of sequences.rows) await client.exec(`ALTER SEQUENCE ${name} RESTART WITH 1000`);
  sourceBefore = await rowsOf(SOURCE);

  const { copyOrganizationWithoutCards } = await import("../src/lib/sandbox-organizations/create");
  const { sandboxCopyJobHandler } = await import("../src/lib/sandbox-organizations/copy-job");
  items = await copyOrganizationWithoutCards(tx, { sourceOrgId: SOURCE, sandboxOrgId: SANDBOX });
  const job = {
    orgId: "admin-org",
    plan: { kind: "sandboxCopy", sourceOrgId: SOURCE, sandboxOrgId: SANDBOX },
  } as BulkJobRow<SandboxCopyJobPlan>;
  const totals = { changedCount: 0, valueBefore: 0, valueAfter: 0 };
  await sandboxCopyJobHandler.runChunk(tx, null as never, { job, items, startIndex: 0, totals });
  await sandboxCopyJobHandler.finish(tx, null as never, job);
});

test("every table an organization owns is copied or left out on purpose", async () => {
  const sandboxRows = await rowsOf(SANDBOX);
  const missing = [...sandboxRows]
    .filter(([name, rows]) => rows.length === 0 && !ORG_TABLES_LEFT_OUT_OF_SANDBOXES.includes(name))
    .map(([name]) => name);
  assert.deepEqual(missing, []);
  for (const name of ORG_TABLES_LEFT_OUT_OF_SANDBOXES) {
    assert.ok(sandboxRows.has(name), `${name} is not an organization table`);
    assert.equal(sandboxRows.get(name)?.length, 0, name);
  }
});

test("copying leaves the original organization unchanged", async () => {
  assert.deepEqual(await rowsOf(SOURCE), sourceBefore);
});

test("nothing in the sandbox points at the original, its members or its integrations", async () => {
  const sourceText = JSON.stringify([...sourceBefore.values()]);
  const sourceGuids = [...new Set(sourceText.match(/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/g))].filter(
    (guid) => guid !== CATALOG_CARD_ID,
  );
  for (const [name, rows] of await rowsOf(SANDBOX)) {
    const text = JSON.stringify(rows);
    for (const guid of sourceGuids) assert.ok(!text.includes(guid), `${name} still holds ${guid}`);
    assert.doesNotMatch(text, /cus_secret|sub_secret|user-9/, name);
    for (const row of rows) {
      for (const [column, value] of Object.entries(row)) {
        if (/user_id$|^discord_.*_id$|token_hash$/.test(column)) assert.equal(value, null, `${name}.${column}`);
        if (/_id$/.test(column) && typeof value === "number" && column !== "game_id" && column !== "clip_id") {
          assert.notEqual(value, FIRST_ID, `${name}.${column}`);
        }
      }
    }
  }
});

test("the sandbox keeps its plan and links its own rows together", async () => {
  const rows = await rowsOf(SANDBOX);
  const only = (name: string) => rows.get(name)![0] as Record<string, any>;
  const { sandboxGuid } = await import("../src/lib/sandbox-organizations/identifiers");
  const card = only("collection_cards");
  const cardGuid = sandboxGuid(SANDBOX, CARD_GUID);
  assert.equal(card.guid, cardGuid);
  assert.equal(card.card_id, CATALOG_CARD_ID);
  assert.equal(card.card.id, CATALOG_CARD_ID);
  assert.equal(card.collection_id, only("collections").id);
  assert.equal(card.location_id, only("storage_locations").id);
  assert.equal(card.intake_lot_id, only("intake_lots").id);
  assert.equal(
    card.captured_image_key,
    `orgs/${SANDBOX}/collections/${sandboxGuid(SANDBOX, COLLECTION_GUID)}/cards/${cardGuid}.jpg`,
  );
  assert.deepEqual(
    [only("org_billing").plan, only("org_billing").status, only("org_billing").stripe_price_id],
    ["business", "active", "price_business"],
  );
  assert.deepEqual(only("bin_sets").fill_storage_location_ids, [only("storage_locations").id]);
  assert.deepEqual(only("bin_sets").fill_storage_location_bins, { [only("storage_locations").id]: [1, 2] });
  assert.equal(only("bins").bin_set, only("bin_sets").id);
  assert.equal(only("preset_workflows").active_step_guid, only("preset_workflow_steps").guid);
  assert.equal(only("preset_workflow_steps").preset_guid, only("bin_sets").guid);
  assert.equal(only("led_rules").sound_clip_id, only("sound_clips").id);
  assert.equal(only("sound_rules").clip_id, 1);
  assert.equal(only("notification_rules").is_enabled, false);
  assert.deepEqual(only("shop_catalogs").collection_ids, [only("collections").id]);
  assert.deepEqual(only("org_profiles").showcase_collection_card_ids, [card.id]);
  assert.equal(only("org_profiles").is_published, false);
  assert.equal(only("org_settings").leaderboard_opt_in, false);
  assert.deepEqual(only("org_settings").sell_config.rules[0].match.collectionGuids, [only("collections").guid]);
  assert.deepEqual(only("org_settings").employee_titles.titles, [{ guid: "title", name: "Buyer" }]);
  assert.deepEqual(only("fulfilment_orders").lines[0].allocations, [cardGuid]);
  assert.deepEqual(only("fulfilment_orders").lines[0].picked, [cardGuid]);
  assert.equal(only("trade_offers").wanted_cards[0].scanId, cardGuid);
  assert.equal(only("trade_offers").counter_wanted_cards, null);
  assert.deepEqual(only("trade_offers").remaining_pick_scan_ids, [cardGuid, sandboxGuid(SANDBOX, SOLD_GUID)]);
  assert.equal(only("accuracy_checks").samples[0].scanId, cardGuid);
  assert.equal(only("card_price_watches").collection_card_id, card.id);
  assert.equal(only("held_card_prices").collection_card_id, card.id);
  assert.equal(only("card_reservations").collection_card_id, card.id);
});

test("the sandbox gets the feature flags its original was chosen for", async () => {
  const flags = await tx.execute<{ key: string; organization_ids: string[] }>(
    sql`SELECT key, organization_ids FROM platform_feature_flags ORDER BY key`,
  );
  assert.deepEqual(flags.rows.map((row) => row.organization_ids), [[SOURCE, SANDBOX], ["other"]]);
});

test("photos and files are listed for copying before the cards", () => {
  assert.deepEqual(items.map((item) => item[0]), ["file", "file", "file", "file", "unmatchedCard", "card"]);
});

test("a repeated sandbox gets a number in its name", async () => {
  const { distinctSandboxName } = await import("../src/lib/sandbox-organizations/create");
  assert.equal(distinctSandboxName("Card Shop", new Set()), "Sandbox: Card Shop");
  assert.equal(
    distinctSandboxName("Card Shop", new Set(["Sandbox: Card Shop", "Sandbox: Card Shop (2)"])),
    "Sandbox: Card Shop (3)",
  );
});

test("scans in a sandbox never reach the scan stats", async () => {
  const { scanStatsInsertOutsideSandboxes } = await import("../src/lib/scan-stats");
  await tx.insert(schema.sandboxOrganizations).values({
    orgId: SANDBOX,
    sourceOrgId: SOURCE,
    createdByUserId: "admin-1",
  });
  const scan = { outcome: "matched", matchPercent: 97.5, hasAlternatives: true, vectorizedOn: "web" };
  const scannedAt = new Date("2026-01-02T03:04:05.678Z");
  await scanStatsInsertOutsideSandboxes({ ...scan, scanId: SOLD_GUID, orgId: SANDBOX, scannedAt }, tx as never);
  await scanStatsInsertOutsideSandboxes({ ...scan, scanId: CARD_GUID, orgId: SOURCE, scannedAt }, tx as never);
  const rows = await tx.select().from(schema.scanStats);
  assert.equal(rows.length, 1);
  assert.deepEqual(
    { ...rows[0], createdAt: null },
    {
      ...scan,
      scanId: CARD_GUID,
      orgId: SOURCE,
      isCorrected: false,
      scannedByUserId: null,
      deviceGuid: null,
      scannedAt,
      createdAt: null,
    },
  );
  await tx.delete(schema.scanStats);
});

test("deleting a sandbox removes its rows and leaves the original alone", async () => {
  const { sandboxDeleteJobHandler } = await import("../src/lib/sandbox-organizations/delete-job");
  const job = {
    orgId: "admin-org",
    plan: { kind: "sandboxDelete", sandboxOrgId: SANDBOX },
  } as BulkJobRow<SandboxDeleteJobPlan>;
  const cards = await client.query<{ id: number }>("SELECT id FROM collection_cards");
  await sandboxDeleteJobHandler.runChunk(tx, null as never, {
    job,
    items: cards.rows.map((card) => card.id),
    startIndex: 0,
    totals: { changedCount: 0, valueBefore: 0, valueAfter: 0 },
  });
  await sandboxDeleteJobHandler.finish(tx, null as never, job);
  const left = [...(await rowsOf(SANDBOX))].filter(([, rows]) => rows.length > 0).map(([name]) => name);
  assert.deepEqual(left, TABLES_CLEARED_BY_FOREIGN_KEYS);
  const flags = await client.query("SELECT 1 FROM platform_feature_flags WHERE $1 = ANY(organization_ids)", [SANDBOX]);
  assert.equal(flags.rows.length, 0);
  assert.deepEqual(await rowsOf(SOURCE), sourceBefore);
});
