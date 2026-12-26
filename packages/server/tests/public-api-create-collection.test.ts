import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { beforeEach, test } from "node:test";
import { apiCreateCollectionBodySchema } from "@magic-vault/shared";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import type { Transaction } from "../src/db";
import * as schema from "../src/db/schema";
import { apiKeyAuditRecorder } from "../src/lib/audit/audit-log";
import type { PublicApiNewCollection } from "../src/lib/interfaces/public-api";
import {
  createPublicApiCollection,
  resolvePublicApiCollectionLanguages,
} from "../src/lib/public-api/collection-writes";
import { PublicApiInputError } from "../src/lib/public-api/pagination";

const ORG = "org-a";
const API_KEY = "3f2b8c1e-9a4d-4c2b-8e1f-1234567890ab";
const client = new PGlite();
const database = drizzle(client, { schema });
const lot: PublicApiNewCollection = {
  name: "Lot 12",
  gameId: 1,
  gameKey: "mtg",
  lang: "en",
  matchAllLanguages: true,
  matchLanguages: ["en", "fr"],
};

function createAsApiKey(
  input: Partial<PublicApiNewCollection> = {},
  { planLimit = null, rowOrgId = ORG }: { planLimit?: number | null; rowOrgId?: string } = {},
) {
  return database.transaction(async (transaction) => {
    const tx = transaction as unknown as Transaction;
    await tx.execute(
      sql`SELECT set_config('request.jwt.claims', ${JSON.stringify({ org_id: ORG })}, true), set_config('role', 'api_service', true)`,
    );
    return createPublicApiCollection(tx, apiKeyAuditRecorder(tx, ORG, API_KEY), rowOrgId, planLimit, {
      ...lot,
      ...input,
    });
  });
}

async function rowsOf(query: string) {
  return (await client.query<Record<string, unknown>>(query)).rows;
}

beforeEach(async () => {
  await client.exec(`
    DROP TABLE IF EXISTS collections, audit_log;
    DROP ROLE IF EXISTS api_service;
    CREATE ROLE api_service;
    CREATE TABLE collections (
      id serial PRIMARY KEY, guid uuid DEFAULT gen_random_uuid(), name text NOT NULL,
      is_active boolean NOT NULL DEFAULT false, game_id integer, lang text NOT NULL DEFAULT 'en',
      match_all_languages boolean NOT NULL DEFAULT false, match_languages text[] NOT NULL DEFAULT '{}',
      sorts_by_game boolean NOT NULL DEFAULT false, is_private boolean NOT NULL DEFAULT false,
      org_id text NOT NULL, discord_scan_channel_id text, discord_scan_thread_id text,
      discord_error_channel_id text, discord_error_thread_id text,
      monitor_link_version integer NOT NULL DEFAULT 0, is_deleted boolean NOT NULL DEFAULT false,
      deleted_at timestamp, created_at timestamp NOT NULL DEFAULT now(), updated_at timestamp NOT NULL DEFAULT now()
    );
    ALTER TABLE collections ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "api-service-policy-select" ON collections FOR SELECT TO api_service
      USING (org_id = (SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id'));
    GRANT SELECT ON collections TO api_service;
    CREATE TABLE audit_log (
      id bigserial PRIMARY KEY, guid uuid DEFAULT gen_random_uuid(), org_id text, entity_type text,
      entity_id text, action text, actor_kind text, actor_user_id text, impersonated_by_user_id text,
      api_key_guid uuid, before jsonb, after jsonb, summary text, details jsonb,
      created_at timestamp NOT NULL DEFAULT now()
    );
    GRANT INSERT ON audit_log TO api_service;
    GRANT USAGE, SELECT ON SEQUENCE audit_log_id_seq TO api_service;
    INSERT INTO collections (name, is_active, org_id) VALUES
      ('Scanning', true, 'org-a'), ('Lot 12', true, 'org-b');
    INSERT INTO collections (name, org_id, is_deleted) VALUES ('Lot 11', 'org-a', true);
  `);
  await client.exec(
    await readFile(
      new URL("../../../drizzle/0317_api_create_collection.sql", import.meta.url),
      "utf8",
    ),
  );
});

test("an API key creates an empty collection and the selected one stays selected", async () => {
  const result = await createAsApiKey();
  assert.equal(result.status, "ok");
  assert.ok(result.status === "ok");
  const [row] = await rowsOf("SELECT * FROM collections WHERE org_id = 'org-a' AND name = 'Lot 12'");
  assert.deepEqual(result.collection, {
    object: "collection",
    id: row.guid,
    name: "Lot 12",
    game: "mtg",
    lang: "en",
    card_count: 0,
  });
  assert.equal(row.game_id, 1);
  assert.equal(row.match_all_languages, true);
  assert.deepEqual(row.match_languages, ["en", "fr"]);
  assert.deepEqual(
    await rowsOf("SELECT name FROM collections WHERE org_id = 'org-a' AND is_active"),
    [{ name: "Scanning" }],
  );
  assert.deepEqual(
    await rowsOf("SELECT entity_type, entity_id, action, actor_kind, api_key_guid FROM audit_log"),
    [{
      entity_type: "collection",
      entity_id: String(row.id),
      action: "collection.created",
      actor_kind: "apiKey",
      api_key_guid: API_KEY,
    }],
  );
});

test("a taken name is refused whatever its case, a deleted collection's name is free", async () => {
  assert.deepEqual(await createAsApiKey({ name: "SCANNING" }), { status: "name_taken" });
  assert.equal((await createAsApiKey({ name: "Lot 11" })).status, "ok");
  assert.deepEqual(await createAsApiKey({ name: "Lot 11" }), { status: "name_taken" });
});

test("the plan's collection limit counts only the organization's live collections", async () => {
  assert.equal((await createAsApiKey({}, { planLimit: 2 })).status, "ok");
  assert.equal((await createAsApiKey({ name: "Lot 13" }, { planLimit: 2 })).status, "limit_reached");
});

test("an API key can't create a collection in another organization", async () => {
  await assert.rejects(createAsApiKey({ name: "Lot 14" }, { rowOrgId: "org-b" }));
});

test("languages the game has no cards in are refused", () => {
  const body = { name: "Lot 12", game: "mtg", lang: "en" };
  const resolve = (input: object) =>
    resolvePublicApiCollectionLanguages(
      apiCreateCollectionBodySchema.parse({ ...body, ...input }),
      ["en", "fr", "ja"],
    );
  assert.deepEqual(resolve({}), { lang: "en", matchAllLanguages: false, matchLanguages: [] });
  assert.deepEqual(resolve({ match_all_languages: true, match_languages: ["fr", "en", "fr"] }), {
    lang: "en",
    matchAllLanguages: true,
    matchLanguages: ["en", "fr"],
  });
  assert.throws(() => resolve({ lang: "de" }), PublicApiInputError);
  assert.throws(() => resolve({ match_all_languages: true, match_languages: ["en", "de"] }), PublicApiInputError);
  assert.throws(() => resolve({ match_languages: ["en"] }), PublicApiInputError);
});

test("the request needs a name, a game and a language", () => {
  const isValid = (body: object) => apiCreateCollectionBodySchema.safeParse(body).success;
  assert.equal(isValid({ name: "Lot 12", game: "mtg", lang: "en" }), true);
  assert.equal(isValid({ name: "   ", game: "mtg", lang: "en" }), false);
  assert.equal(isValid({ name: "x".repeat(51), game: "mtg", lang: "en" }), false);
  assert.equal(isValid({ name: "Lot 12", lang: "en" }), false);
  assert.equal(isValid({ name: "Lot 12", game: "mtg" }), false);
});
