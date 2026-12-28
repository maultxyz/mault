/**
 * Wipes and rebuilds the demo organization used for tutorial videos and store images.
 *
 * Create the organization in the app first (signed in as the demo account), then:
 *   pnpm seed:demo-org                                         # dry run: catalog check only
 *   pnpm seed:demo-org --owner-email <email>                   # dry run: also finds the org
 *   pnpm seed:demo-org --owner-email <email> --apply           # wipe and rebuild it
 *   pnpm seed:demo-org --owner-email <email> --only-price-warnings --apply # add price warnings, keep everything else
 *
 * Options:
 *   --owner-email <email>  the demo account that owns the organization (required with --apply)
 *   --org-name <name>      exact organization name (default "Copper Lantern Games")
 *   --only-price-warnings  only turn price warnings on and add some, nothing is wiped
 *   --apply                write to the database
 *
 * Everything the organization holds is deleted first (whole-org purge), then rebuilt with the
 * same data on every run: collections, storage, presets, pricing rules, picks, buys, sales,
 * trade offers and a few months of backdated scan and value history. It also gives the
 * organization the business plan (when billing is on) and turns every feature flag that is
 * off or rolled out to chosen organizations on for it.
 *
 * Writes go to whatever DATABASE_URL points at: the target host is printed first.
 * The running API caches plans and feature flags: clear caches (admin Caches page) or restart it.
 */
import { randomUUID } from "node:crypto";
import { parseArgs } from "node:util";
import {
  CARD_CONDITIONS,
  FEATURE_FLAG_KEYS,
  type FeatureFlagKey,
  SCAN_RULE_MARKET_VALUE_USD_FIELD,
  cardPriceFor,
  detectedFoilFamily,
  explainCardBin,
  resolveScanFoilType,
  toRuleCard,
  toSellPriceConfig,
  withScanRuleFields,
  type BinCondition,
  type BinConfig,
  type BinRuleGroup,
  type CardCondition,
  type FieldMeta,
  type OrderLineInput,
  type PlayingCard,
  type ScanRouteReason,
  type SaleChannel,
  type SellPriceConfig,
  type TradeOfferOfferedCard,
  type TradeOfferWantedCard,
  RESERVATION_PICK_SALES_CHANNEL,
} from "@magic-vault/shared";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db, pool, type Transaction } from "../src/db";
import {
  binSets,
  bins,
  cardImageVectors,
  cardSales,
  collectionCards,
  collectionValueSnapshots,
  collections,
  devices,
  fulfilmentOrders,
  games,
  importTemplates,
  intakeLots,
  orgBilling,
  orgCardStatsDirty,
  orgDailyScanUsage,
  orgInventorySnapshots,
  orgSettings,
  platformFeatureFlags,
  presetWorkflowSteps,
  presetWorkflows,
  scanStats,
  storageLocations,
  tradeOffers,
} from "../src/db/schema";
import { logActivity } from "../src/lib/activity-log";
import { automaticAuditRecorder, userAuditRecorder } from "../src/lib/audit/audit-log";
import { resolveCardSearchForGame } from "../src/lib/card-search/resolve";
import { searchCardsByIds } from "../src/lib/card-search/stored-cards";
import { loadSellPriceConfig } from "../src/lib/card-pricing";
import {
  DEMO_ORG_BULK_CANDIDATES_PER_SET,
  DEMO_ORG_BULK_COST_EACH,
  DEMO_ORG_BULK_RARITIES,
  DEMO_ORG_BULK_SET_CODES,
  DEMO_ORG_CANDIDATE_PRINTINGS_PER_NAME,
  DEMO_ORG_CARD_SALES,
  DEMO_ORG_CARDS_STILL_IN_BINS_DAYS,
  DEMO_ORG_CASH_OFFER_SHARE,
  DEMO_ORG_COLLECTIONS,
  DEMO_ORG_CONDITION_WEIGHTS,
  DEMO_ORG_COST_SHARE,
  DEMO_ORG_CREDIT_OFFER_SHARE,
  DEMO_ORG_CURRENCY,
  DEMO_ORG_DEFAULT_NAME,
  DEMO_ORG_DEVICE_NAME,
  DEMO_ORG_FALLBACK_PRICING_RULE,
  DEMO_ORG_FOIL_SHARE,
  DEMO_ORG_GROWTH,
  DEMO_ORG_HISTORY_DAYS,
  DEMO_ORG_INSERT_BATCH_SIZE,
  DEMO_ORG_INTAKE_LOTS,
  DEMO_ORG_MODULE_COUNT,
  DEMO_ORG_MTG_NAMES,
  DEMO_ORG_ORDERS,
  DEMO_ORG_POKEMON_NAMES,
  DEMO_ORG_PRICE_SOURCE,
  DEMO_ORG_PRICING_RULES,
  DEMO_ORG_RANDOM_SEED,
  DEMO_ORG_SALE_MARKUP,
  DEMO_ORG_SALES_DAYS,
  DEMO_ORG_SCAN_HOURS_UTC,
  DEMO_ORG_SHOWCASE_CARDS,
  DEMO_ORG_SKIPPED_RARITIES,
  DEMO_ORG_STORAGE_LOCATIONS,
  DEMO_ORG_TRADE_LINK_DAYS,
  DEMO_ORG_TRADE_LINK_LABEL,
  DEMO_ORG_TRADE_OFFERS,
  DEMO_ORG_UNMATCHED_SHARE,
  DEMO_ORG_UNREVIEWED_CARDS,
  DEMO_ORG_VALUE_DRIFT,
  DEMO_ORG_VALUE_HISTORY_DAYS,
  DEMO_ORG_WEEKDAY_SCAN_WEIGHTS,
} from "../src/lib/constants/demo-org";
import { CARD_API_USER_AGENT } from "../src/lib/constants/card-search";
import { SCAN_OUTCOME_MATCHED, SCAN_OUTCOME_UNMATCHED } from "../src/lib/constants/scan-stats";
import { createDemoPriceWarnings } from "../src/lib/demo-price-warnings";
import { getOrCreateDevice } from "../src/lib/devices";
import { hashGuestKey } from "../src/lib/guest-keys";
import { loadOrderLineProductNames, withOrderLineNames } from "../src/lib/order-line-products";
import { allocateOrderLines } from "../src/lib/orders";
import { ActiveSubscriptionError, purgeOrgData, purgeOrgServerData } from "../src/lib/org-purge";
import { loadOrgPricing } from "../src/lib/price-source";
import { runReprice } from "../src/lib/reprice";
import { ruleGroupSchema } from "../src/lib/rule-groups";
import { toSavedCardSnapshots } from "../src/lib/saved-cards";
import { storeScanImage } from "../src/lib/scan-images";
import { issueShareLink } from "../src/lib/share-links";
import { moveCardsToLocation } from "../src/lib/storage-locations";
import { isBillingEnabled } from "../src/lib/stripe";

const ONE_MINUTE_MS = 60_000;
const ONE_HOUR_MS = 60 * ONE_MINUTE_MS;
const ONE_DAY_MS = 24 * ONE_HOUR_MS;
const MINUTES_PER_DAY = 24 * 60;
const SKIPPED_RARITIES = new Set<string>(DEMO_ORG_SKIPPED_RARITIES);
const PRESET_NAMES = { mtg: "Singles by color", pokemon: "Pokémon by type" } as const;

type DemoGameKey = "mtg" | "pokemon";
type DemoCollectionKey = keyof typeof DEMO_ORG_COLLECTIONS;

interface DemoGame {
  id: number;
  key: DemoGameKey;
  ruleFields: FieldMeta[];
}

interface CatalogChoice {
  card: PlayingCard;
  alternatives: PlayingCard[];
}

interface DemoCopy {
  guid: string;
  collectionKey: DemoCollectionKey;
  gameKey: DemoGameKey;
  choice: CatalogChoice;
  condition: CardCondition;
  foilType: string | null;
  createdAt: Date;
  price: number;
  acquisitionCost: number;
  intakeLotIndex: number | null;
  isUnreviewed: boolean;
  binNumber: number | null;
  routeReason: ScanRouteReason | null;
  isStillInBin: boolean;
  id?: number;
}

interface DemoPresetBin {
  binNumber: number;
  rules: BinRuleGroup;
  isCatchAll: boolean;
}

interface DemoRouting {
  game: DemoGame;
  presetBins: DemoPresetBin[];
  configs: BinConfig[];
}

interface DemoOrg {
  orgId: string;
  ownerUserId: string;
}

const { values } = parseArgs({
  options: {
    "owner-email": { type: "string" },
    "org-name": { type: "string", default: DEMO_ORG_DEFAULT_NAME },
    "only-price-warnings": { type: "boolean", default: false },
    apply: { type: "boolean", default: false },
  },
});

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

const random = createRandom(DEMO_ORG_RANDOM_SEED);
const now = new Date();

function randomBetween(min: number, max: number): number {
  return min + random() * (max - min);
}

function randomInteger(min: number, max: number): number {
  return Math.floor(randomBetween(min, max + 1));
}

function pickOne<T>(items: readonly T[]): T {
  return items[Math.floor(random() * items.length)];
}

function pickWeighted<T>(items: readonly T[], weightOf: (item: T) => number): T {
  const total = items.reduce((sum, item) => sum + weightOf(item), 0);
  let remaining = random() * total;
  for (const item of items) {
    remaining -= weightOf(item);
    if (remaining <= 0) return item;
  }
  return items[items.length - 1];
}

function shuffled<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

function seededUuid(): string {
  const hex = Array.from({ length: 32 }, () => Math.floor(random() * 16).toString(16)).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function roundCents(value: number): number {
  return Math.round(value * 100) / 100;
}

function utcDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function startOfUtcDay(daysAgo: number): Date {
  const day = new Date(now.getTime() - daysAgo * ONE_DAY_MS);
  return new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()));
}

function scanTimeOnDay(daysAgo: number): Date {
  if (daysAgo === 0) return new Date(now.getTime() - randomInteger(10, 240) * ONE_MINUTE_MS);
  const minutes = randomInteger(DEMO_ORG_SCAN_HOURS_UTC.first * 60, DEMO_ORG_SCAN_HOURS_UTC.last * 60);
  return new Date(startOfUtcDay(daysAgo).getTime() + minutes * ONE_MINUTE_MS);
}

function dayWeight(daysAgo: number, historyDays: number): number {
  const weekday = startOfUtcDay(daysAgo).getUTCDay();
  const progress = 1 - daysAgo / historyDays;
  const growth = DEMO_ORG_GROWTH.start + (DEMO_ORG_GROWTH.end - DEMO_ORG_GROWTH.start) * progress;
  return DEMO_ORG_WEEKDAY_SCAN_WEIGHTS[weekday] * growth;
}

function randomDaysAgo(historyDays: number): number {
  const days = Array.from({ length: historyDays }, (_, index) => index);
  return pickWeighted(days, (daysAgo) => dayWeight(daysAgo, historyDays));
}

function textArraySql(items: readonly string[]) {
  return sql`ARRAY[${sql.join(items.map((item) => sql`${item}`), sql`, `)}]::text[]`;
}

function copyPrice(card: PlayingCard, foilType: string | null): number {
  return cardPriceFor(card, { isFoil: foilType != null, foilType }, DEMO_ORG_PRICE_SOURCE) ?? 0;
}

async function findDemoOrg(ownerEmail: string, orgName: string): Promise<DemoOrg> {
  const result =
    process.env.AUTH_PROVIDER === "local"
      ? await db.execute<{ org_id: string; user_id: string }>(sql`
          SELECT o.id AS org_id, u.id AS user_id
          FROM own_auth_organisations o
          JOIN own_auth_organisation_members m ON m.organisation_id = o.id AND m.status = 'active'
          JOIN own_auth_users u ON u.id = m.user_id
          WHERE lower(u.email) = lower(${ownerEmail}) AND o.name = ${orgName}
            AND o.disabled_at IS NULL AND m.role IN ('owner', 'admin')
        `)
      : await db.execute<{ org_id: string; user_id: string }>(sql`
          SELECT o.id AS org_id, u.id AS user_id
          FROM neon_auth.organization o
          JOIN neon_auth.member m ON m."organizationId" = o.id
          JOIN neon_auth.user u ON u.id = m."userId"
          WHERE lower(u.email) = lower(${ownerEmail}) AND o.name = ${orgName}
            AND m.role IN ('owner', 'admin')
        `);
  if (result.rows.length === 0) {
    fail(`No organization named "${orgName}" where ${ownerEmail} is an owner or admin. Create it in the app first.`);
  }
  if (result.rows.length > 1) fail(`More than one organization is named "${orgName}". Rename the others first.`);
  return { orgId: result.rows[0].org_id, ownerUserId: result.rows[0].user_id };
}

async function loadDemoGame(key: DemoGameKey): Promise<DemoGame> {
  const game = await db.query.games.findFirst({
    where: and(eq(games.key, key), eq(games.isDeleted, false)),
    columns: { id: true, fieldDefinitions: true },
  });
  if (!game) fail(`Game "${key}" not found.`);
  const fieldDefinitions = (game.fieldDefinitions ?? []) as FieldMeta[];
  return { id: game.id, key, ruleFields: withScanRuleFields(fieldDefinitions, [], key) };
}

function isUsablePrinting(card: PlayingCard): boolean {
  return (
    card.image?.small != null &&
    (card.price != null || card.priceFoil != null) &&
    !SKIPPED_RARITIES.has(String(card.rarity ?? "").toLowerCase())
  );
}

function sortedByPrice(cards: PlayingCard[]): PlayingCard[] {
  return [...cards].sort(
    (left, right) => (left.price ?? left.priceFoil ?? 0) - (right.price ?? right.priceFoil ?? 0),
  );
}

async function loadCatalogByNames(
  gameKey: DemoGameKey,
  names: readonly string[],
): Promise<{ choices: CatalogChoice[]; missing: string[] }> {
  const rows = await db.execute<{ card_id: string; name: string }>(sql`
    SELECT picked.card_id, picked.name
    FROM unnest(${textArraySql(names)}) AS wanted(name)
    CROSS JOIN LATERAL (
      SELECT c.card_id, c.name
      FROM ${cardImageVectors} c
      WHERE c.game_key = ${gameKey} AND c.lang = 'en' AND c.name = wanted.name AND c.data IS NOT NULL
      ORDER BY c.card_id
      LIMIT ${DEMO_ORG_CANDIDATE_PRINTINGS_PER_NAME}
    ) picked
  `);
  const resolved = resolveCardSearchForGame(gameKey, "en") ?? fail(`No card adapter for "${gameKey}".`);
  const cardsById = await searchCardsByIds(resolved, rows.rows.map((row) => row.card_id));
  const printingsByName = new Map<string, PlayingCard[]>();
  for (const row of rows.rows) {
    const card = cardsById.get(row.card_id);
    if (!card || !isUsablePrinting(card)) continue;
    printingsByName.set(row.name, [...(printingsByName.get(row.name) ?? []), card]);
  }
  const choices: CatalogChoice[] = [];
  const missing: string[] = [];
  for (const name of names) {
    const printings = sortedByPrice(printingsByName.get(name) ?? []);
    if (printings.length === 0) {
      missing.push(name);
      continue;
    }
    const card = printings[Math.floor((printings.length - 1) / 2)];
    choices.push({ card, alternatives: printings.filter((printing) => printing !== card).slice(0, 3) });
  }
  return { choices, missing };
}

async function loadBulkCatalog(): Promise<CatalogChoice[]> {
  const ids: string[] = [];
  for (const setCode of DEMO_ORG_BULK_SET_CODES) {
    const rows = await db
      .select({ cardId: cardImageVectors.cardId })
      .from(cardImageVectors)
      .where(
        and(
          eq(cardImageVectors.gameKey, "mtg"),
          eq(cardImageVectors.lang, "en"),
          sql`lower(${cardImageVectors.setCode}) = ${setCode}`,
          inArray(cardImageVectors.rarity, [...DEMO_ORG_BULK_RARITIES]),
          sql`${cardImageVectors.data} IS NOT NULL`,
        ),
      )
      .orderBy(cardImageVectors.cardId)
      .limit(DEMO_ORG_BULK_CANDIDATES_PER_SET);
    ids.push(...rows.map((row) => row.cardId));
  }
  const resolved = resolveCardSearchForGame("mtg", "en") ?? fail('No card adapter for "mtg".');
  const cards = [...(await searchCardsByIds(resolved, ids)).values()].filter(isUsablePrinting);
  return cards.map((card) => ({ card, alternatives: [] }));
}

function condition(id: string, field: string, operator: BinCondition["operator"], value: BinCondition["value"]): BinCondition {
  return { id, field, operator, value };
}

function ruleGroup(conditions: BinCondition[]): BinRuleGroup {
  return { id: seededUuid(), combinator: "and", conditions };
}

function demoPresetBins(gameKey: DemoGameKey): DemoPresetBin[] {
  const id = () => seededUuid();
  const rulesByBin: BinRuleGroup[] =
    gameKey === "mtg"
      ? [
          ruleGroup([
            condition(id(), "rarity", "in", ["rare", "mythic"]),
            condition(id(), SCAN_RULE_MARKET_VALUE_USD_FIELD, "gte", 10),
          ]),
          ruleGroup([condition(id(), "type_line", "contains", "Land")]),
          ruleGroup([condition(id(), "color_identity", "contains_any", ["W", "U"])]),
          ruleGroup([condition(id(), "color_identity", "contains_any", ["B", "R"])]),
          ruleGroup([condition(id(), "color_identity", "contains_any", ["G"])]),
          ruleGroup([condition(id(), "color_identity", "count_equals", 0)]),
        ]
      : [
          ruleGroup([
            condition(id(), "rarity", "in", [
              "double rare",
              "ultra rare",
              "illustration rare",
              "special illustration rare",
              "hyper rare",
            ]),
            condition(id(), SCAN_RULE_MARKET_VALUE_USD_FIELD, "gte", 5),
          ]),
          ruleGroup([condition(id(), "trainertype", "is_not_null", "")]),
          ruleGroup([condition(id(), "types", "contains_any", ["Fire", "Fighting"])]),
          ruleGroup([condition(id(), "types", "contains_any", ["Water", "Lightning"])]),
          ruleGroup([condition(id(), "types", "contains_any", ["Grass", "Psychic"])]),
          ruleGroup([condition(id(), "types", "contains_any", ["Darkness", "Metal", "Dragon", "Colorless"])]),
        ];
  return [
    ...rulesByBin.map((rules, index) => ({ binNumber: index + 1, rules: ruleGroupSchema.parse(rules), isCatchAll: false })),
    { binNumber: rulesByBin.length + 1, rules: { id: seededUuid(), combinator: "and", conditions: [] }, isCatchAll: true },
  ];
}

function assertRuleFieldsExist(game: DemoGame, presetBins: DemoPresetBin[]): void {
  const known = new Set(game.ruleFields.map((field) => field.field));
  for (const bin of presetBins) {
    for (const item of bin.rules.conditions) {
      if ("field" in item && !known.has(item.field)) {
        fail(`Rule field "${item.field}" is not a ${game.key} field. Check the game's field definitions.`);
      }
    }
  }
}

function demoFoilType(card: PlayingCard, gameKey: DemoGameKey): string | null {
  const wantsFoil = card.priceFoil != null && !card.hasNoFoilPrinting && random() < DEMO_ORG_FOIL_SHARE;
  return resolveScanFoilType({
    card,
    sessionFoilType: wantsFoil ? detectedFoilFamily(card, [], gameKey) : null,
    foilDetection: null,
    fallbackFoilTypes: [],
    gameKey,
    isFoilStarDetectionEnabled: false,
  });
}

function demoCondition(): CardCondition {
  const picked = pickWeighted(DEMO_ORG_CONDITION_WEIGHTS, (entry) => entry.weight).condition;
  return CARD_CONDITIONS.includes(picked) ? picked : "NM";
}

function buildCopies(
  collectionKey: DemoCollectionKey,
  choices: CatalogChoice[],
  count: number,
  weightOf: (choice: CatalogChoice) => number,
): DemoCopy[] {
  const gameKey = DEMO_ORG_COLLECTIONS[collectionKey].gameKey;
  return Array.from({ length: count }, () => {
    const choice = pickWeighted(choices, weightOf);
    const foilType = demoFoilType(choice.card, gameKey);
    const price = copyPrice(choice.card, foilType);
    const isBulk = collectionKey === "magicBulk";
    return {
      guid: randomUUID(),
      collectionKey,
      gameKey,
      choice,
      condition: isBulk ? "NM" : demoCondition(),
      foilType,
      createdAt: scanTimeOnDay(randomDaysAgo(DEMO_ORG_HISTORY_DAYS)),
      price,
      acquisitionCost: isBulk
        ? DEMO_ORG_BULK_COST_EACH
        : roundCents(price * randomBetween(DEMO_ORG_COST_SHARE.min, DEMO_ORG_COST_SHARE.max)),
      intakeLotIndex: null,
      isUnreviewed: false,
      binNumber: null,
      routeReason: null,
      isStillInBin: false,
    };
  });
}

function placeIntakeLots(copies: DemoCopy[]): void {
  const singles = shuffled(copies.filter((copy) => copy.collectionKey === "magicSingles"));
  let offset = 0;
  DEMO_ORG_INTAKE_LOTS.forEach((lot, lotIndex) => {
    const lotStart = scanTimeOnDay(lot.daysAgo);
    for (const [index, copy] of singles.slice(offset, offset + lot.cards).entries()) {
      copy.intakeLotIndex = lotIndex;
      copy.createdAt = new Date(lotStart.getTime() + index * ONE_MINUTE_MS);
      copy.acquisitionCost = roundCents(
        copy.price * (lot.payoutMethod === "cash" ? DEMO_ORG_CASH_OFFER_SHARE : DEMO_ORG_CREDIT_OFFER_SHARE),
      );
    }
    offset += lot.cards;
  });
}

function buildRouting(gamesByKey: Map<DemoGameKey, DemoGame>): Map<DemoGameKey, DemoRouting> {
  const routing = new Map<DemoGameKey, DemoRouting>();
  for (const [gameKey, game] of gamesByKey) {
    const presetBins = demoPresetBins(gameKey);
    assertRuleFieldsExist(game, presetBins);
    routing.set(gameKey, {
      game,
      presetBins,
      configs: presetBins.map((bin) => ({ guid: seededUuid(), ...bin })),
    });
  }
  return routing;
}

function routeCopies(copies: DemoCopy[], configsByGame: Map<DemoGameKey, DemoRouting>): void {
  const binCutoff = startOfUtcDay(DEMO_ORG_CARDS_STILL_IN_BINS_DAYS - 1).getTime();
  for (const copy of copies) {
    const routing = configsByGame.get(copy.gameKey)!;
    const ruleCard = toRuleCard(copy.choice.card, { isFoil: copy.foilType != null, foilType: copy.foilType });
    const explained = explainCardBin(ruleCard, routing.configs, routing.game.ruleFields);
    copy.binNumber = explained.bin?.binNumber ?? null;
    copy.routeReason = explained.reason;
    copy.isStillInBin = copy.createdAt.getTime() >= binCutoff && copy.intakeLotIndex === null;
  }
}

function markUnreviewedCopies(copies: DemoCopy[]): void {
  const recent = copies
    .filter((copy) => copy.collectionKey === "magicSingles" && copy.choice.alternatives.length > 0)
    .sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime())
    .slice(0, DEMO_ORG_UNREVIEWED_CARDS);
  for (const copy of recent) copy.isUnreviewed = true;
}

async function wipeOrg(orgId: string): Promise<void> {
  try {
    await db.transaction(async (tx) => {
      await purgeOrgData(tx, orgId);
      await tx.delete(presetWorkflowSteps).where(eq(presetWorkflowSteps.orgId, orgId));
      await tx.delete(presetWorkflows).where(eq(presetWorkflows.orgId, orgId));
      await tx.delete(importTemplates).where(eq(importTemplates.orgId, orgId));
      await tx.delete(orgDailyScanUsage).where(eq(orgDailyScanUsage.orgId, orgId));
      await tx.delete(orgCardStatsDirty).where(eq(orgCardStatsDirty.orgId, orgId));
      await tx.delete(scanStats).where(eq(scanStats.orgId, orgId));
    });
  } catch (error) {
    if (error instanceof ActiveSubscriptionError) {
      fail("This organization has a live Stripe subscription. Cancel it before seeding demo data.");
    }
    throw error;
  }
  await purgeOrgServerData(orgId);
}

async function enableFeatureFlags(orgId: string, keys: readonly FeatureFlagKey[] = FEATURE_FLAG_KEYS): Promise<string[]> {
  const rows = await db.select().from(platformFeatureFlags);
  const rowsByKey = new Map(rows.map((row) => [row.key, row]));
  const changed: string[] = [];
  for (const key of keys) {
    const row = rowsByKey.get(key);
    if (row && row.rollout !== "off" && row.rollout !== "organizations") continue;
    if (row?.rollout === "organizations" && row.organizationIds.includes(orgId)) continue;
    const organizationIds = [...new Set([...(row?.organizationIds ?? []), orgId])];
    await db
      .insert(platformFeatureFlags)
      .values({ key, rollout: "organizations", organizationIds })
      .onConflictDoUpdate({
        target: platformFeatureFlags.key,
        set: { rollout: "organizations", organizationIds, updatedAt: new Date() },
      });
    changed.push(key);
  }
  return changed;
}

async function insertInBatches<T>(items: T[], insert: (batch: T[]) => Promise<unknown>): Promise<void> {
  for (let start = 0; start < items.length; start += DEMO_ORG_INSERT_BATCH_SIZE) {
    await insert(items.slice(start, start + DEMO_ORG_INSERT_BATCH_SIZE));
  }
}

async function createPresets(tx: Transaction, orgId: string, routing: Map<DemoGameKey, DemoRouting>): Promise<void> {
  for (const [gameKey, { game, configs }] of routing) {
    const [preset] = await tx
      .insert(binSets)
      .values({ name: PRESET_NAMES[gameKey], isActive: true, gameId: game.id, orgId, createdAt: startOfUtcDay(DEMO_ORG_HISTORY_DAYS) })
      .returning({ id: binSets.id });
    await tx.insert(bins).values(
      configs.map((config) => ({
        guid: config.guid,
        binNumber: config.binNumber,
        rules: config.rules,
        isCatchAll: config.isCatchAll ?? false,
        binSet: preset.id,
        orgId,
      })),
    );
  }
}

async function createCollections(
  tx: Transaction,
  orgId: string,
  gamesByKey: Map<DemoGameKey, DemoGame>,
): Promise<Map<DemoCollectionKey, { id: number; guid: string; name: string }>> {
  const created = new Map<DemoCollectionKey, { id: number; guid: string; name: string }>();
  const listOrder: DemoCollectionKey[] = ["magicBulk", "pokemonSingles", "magicSingles"];
  for (const [index, key] of listOrder.entries()) {
    const config = DEMO_ORG_COLLECTIONS[key];
    const [row] = await tx
      .insert(collections)
      .values({
        name: config.name,
        gameId: gamesByKey.get(config.gameKey)!.id,
        lang: "en",
        orgId,
        isActive: key === "magicSingles",
        createdAt: startOfUtcDay(DEMO_ORG_HISTORY_DAYS),
        updatedAt: new Date(now.getTime() - (listOrder.length - index) * ONE_MINUTE_MS),
      })
      .returning({ id: collections.id, guid: collections.guid });
    created.set(key, { id: row.id, guid: row.guid!, name: config.name });
  }
  return created;
}

async function fetchImageAsDataUrl(url: string): Promise<string | null> {
  const response = await fetch(url, { headers: { "User-Agent": CARD_API_USER_AGENT } });
  if (!response.ok) return null;
  const contentType = response.headers.get("content-type") ?? "image/jpeg";
  const body = Buffer.from(await response.arrayBuffer());
  return `data:${contentType};base64,${body.toString("base64")}`;
}

async function attachReviewScanPhotos(orgId: string, copies: DemoCopy[]): Promise<number> {
  const reviewCopies = copies.filter((copy) => copy.isUnreviewed);
  if (reviewCopies.length === 0) return 0;
  const rows = await db
    .select({ scanId: collectionCards.guid, collectionGuid: collections.guid })
    .from(collectionCards)
    .innerJoin(collections, eq(collections.id, collectionCards.collectionId))
    .where(
      and(
        eq(collectionCards.orgId, orgId),
        inArray(
          collectionCards.guid,
          reviewCopies.map((copy) => copy.guid),
        ),
      ),
    );
  const collectionGuidByScanId = new Map(rows.map((row) => [row.scanId!, row.collectionGuid!]));
  let attached = 0;
  for (const copy of reviewCopies) {
    const imageUrl = copy.choice.card.image?.normal;
    const collectionGuid = collectionGuidByScanId.get(copy.guid);
    if (!imageUrl?.startsWith("http") || !collectionGuid) continue;
    const dataUrl = await fetchImageAsDataUrl(imageUrl);
    if (!dataUrl) continue;
    const stored = await storeScanImage({ orgId, collectionGuid, scanId: copy.guid, kind: "cards" }, dataUrl);
    await db
      .update(collectionCards)
      .set({ capturedImageKey: stored.key, capturedImageDataUrl: stored.dataUrl })
      .where(and(eq(collectionCards.orgId, orgId), eq(collectionCards.guid, copy.guid)));
    attached += 1;
  }
  return attached;
}

async function insertCopies(
  tx: Transaction,
  orgId: string,
  ownerUserId: string,
  deviceId: number,
  copies: DemoCopy[],
  collectionIds: Map<DemoCollectionKey, { id: number }>,
  intakeLotIds: number[],
): Promise<void> {
  const savedByCardId = new Map<string, Awaited<ReturnType<typeof toSavedCardSnapshots>>>();
  for (const copy of copies) {
    const key = `${copy.gameKey}:${copy.choice.card.id}:${copy.isUnreviewed}`;
    if (savedByCardId.has(key)) continue;
    savedByCardId.set(
      key,
      await toSavedCardSnapshots(
        { gameKey: copy.gameKey, lang: "en" },
        copy.choice.card,
        copy.isUnreviewed ? copy.choice.alternatives : null,
      ),
    );
  }
  const ordered = [...copies].sort((left, right) => left.createdAt.getTime() - right.createdAt.getTime());
  await insertInBatches(ordered, async (batch) => {
    const inserted = await tx
      .insert(collectionCards)
      .values(
        batch.map((copy) => {
          const saved = savedByCardId.get(`${copy.gameKey}:${copy.choice.card.id}:${copy.isUnreviewed}`)!;
          return {
            guid: copy.guid,
            collectionId: collectionIds.get(copy.collectionKey)!.id,
            cardId: copy.choice.card.id,
            card: saved.card,
            alternativeMatches: saved.alternativeMatches,
            scannedAt: copy.createdAt,
            binNumber: copy.binNumber,
            routeReason: copy.routeReason,
            binEmptiedAt:
              copy.isStillInBin || copy.collectionKey !== "magicBulk" ? null : new Date(copy.createdAt.getTime() + ONE_DAY_MS),
            isFoil: copy.foilType != null,
            foilType: copy.foilType,
            condition: copy.condition,
            isReviewed: !copy.isUnreviewed,
            lowConfidenceMatch: copy.isUnreviewed,
            scannedByUserId: ownerUserId,
            scannedByDeviceId: deviceId,
            intakeLotId: copy.intakeLotIndex === null ? null : intakeLotIds[copy.intakeLotIndex],
            acquisitionCost: copy.acquisitionCost,
            acquisitionCurrency: DEMO_ORG_CURRENCY,
            acquiredAt: copy.createdAt,
            orgId,
            createdAt: copy.createdAt,
            updatedAt: copy.createdAt,
          };
        }),
      )
      .returning({ id: collectionCards.id, guid: collectionCards.guid });
    const idsByGuid = new Map(inserted.map((row) => [row.guid, row.id]));
    for (const copy of batch) copy.id = idsByGuid.get(copy.guid);
  });
}

async function createIntakeLots(
  tx: Transaction,
  orgId: string,
  ownerUserId: string,
  collectionId: number,
  copies: DemoCopy[],
): Promise<number[]> {
  const ids: number[] = [];
  for (const [lotIndex, lot] of DEMO_ORG_INTAKE_LOTS.entries()) {
    const lotCopies = copies.filter((copy) => copy.intakeLotIndex === lotIndex);
    const marketTotal = roundCents(lotCopies.reduce((sum, copy) => sum + copy.price, 0));
    const cashOffer = roundCents(marketTotal * DEMO_ORG_CASH_OFFER_SHARE);
    const creditOffer = roundCents(marketTotal * DEMO_ORG_CREDIT_OFFER_SHARE);
    const acceptedAt = scanTimeOnDay(lot.daysAgo);
    const [row] = await tx
      .insert(intakeLots)
      .values({
        orgId,
        collectionId,
        ownsCollection: false,
        sourceType: "customer",
        customerName: lot.customerName,
        status: "accepted",
        payoutMethod: lot.payoutMethod,
        marketTotal,
        cashOffer,
        creditOffer,
        paidTotal: lot.payoutMethod === "cash" ? cashOffer : creditOffer,
        currency: DEMO_ORG_CURRENCY,
        cardCount: lotCopies.length,
        createdByUserId: ownerUserId,
        closedByUserId: ownerUserId,
        acceptedAt,
        closedAt: acceptedAt,
        createdAt: new Date(acceptedAt.getTime() - ONE_HOUR_MS),
        updatedAt: acceptedAt,
      })
      .returning({ id: intakeLots.id, guid: intakeLots.guid });
    ids.push(row.id);
    const audit = userAuditRecorder(tx, orgId, ownerUserId);
    await logActivity(audit, {
      action: "intake.created",
      summary: lot.customerName,
      details: { lotGuid: row.guid, collectionName: DEMO_ORG_COLLECTIONS.magicSingles.name },
      occurredAt: new Date(acceptedAt.getTime() - ONE_HOUR_MS),
    });
    await logActivity(audit, {
      action: "intake.accepted",
      summary: lot.customerName,
      details: {
        lotGuid: row.guid,
        cards: lotCopies.length,
        payoutMethod: lot.payoutMethod,
        paidTotal: lot.payoutMethod === "cash" ? cashOffer : creditOffer,
        currency: DEMO_ORG_CURRENCY,
      },
      occurredAt: acceptedAt,
    });
  }
  return ids;
}

async function createStorage(tx: Transaction, orgId: string, copies: DemoCopy[]): Promise<number> {
  const createLocation = async (name: string, capacity: number) => {
    const [row] = await tx
      .insert(storageLocations)
      .values({ name, orgId, capacity, createdAt: startOfUtcDay(DEMO_ORG_HISTORY_DAYS) })
      .returning({ id: storageLocations.id });
    return row.id;
  };
  const move = async (locationId: number, placed: DemoCopy[]) => {
    if (placed.length === 0) return;
    await moveCardsToLocation(tx, null, { orgId, locationId, scanIds: placed.map((copy) => copy.guid) });
  };
  const stored = (key: DemoCollectionKey) =>
    copies.filter((copy) => copy.collectionKey === key && !copy.isStillInBin);
  const magic = stored("magicSingles").sort((left, right) => right.price - left.price);
  const showcase = magic.slice(0, DEMO_ORG_SHOWCASE_CARDS);
  const binderCandidates = magic.slice(DEMO_ORG_SHOWCASE_CARDS).filter((copy) => copy.binNumber === 1);
  const binder = binderCandidates.slice(0, DEMO_ORG_STORAGE_LOCATIONS.rareBinder.capacity);
  const inBinderOrShowcase = new Set([...showcase, ...binder]);
  const boxed = magic.filter((copy) => !inBinderOrShowcase.has(copy));

  await move(await createLocation(DEMO_ORG_STORAGE_LOCATIONS.showcase.name, DEMO_ORG_STORAGE_LOCATIONS.showcase.capacity), showcase);
  await move(await createLocation(DEMO_ORG_STORAGE_LOCATIONS.rareBinder.name, DEMO_ORG_STORAGE_LOCATIONS.rareBinder.capacity), binder);
  let boxOffset = 0;
  for (const box of DEMO_ORG_STORAGE_LOCATIONS.magicBoxes) {
    const boxCopies = boxed.slice(boxOffset, boxOffset + Math.ceil(boxed.length / DEMO_ORG_STORAGE_LOCATIONS.magicBoxes.length));
    boxOffset += boxCopies.length;
    await move(await createLocation(box.name, box.capacity), boxCopies);
  }
  const pokemonBox = DEMO_ORG_STORAGE_LOCATIONS.pokemonBox;
  await move(await createLocation(pokemonBox.name, pokemonBox.capacity), stored("pokemonSingles"));
  return 3 + DEMO_ORG_STORAGE_LOCATIONS.magicBoxes.length;
}

async function writeScanHistory(
  tx: Transaction,
  orgId: string,
  ownerUserId: string,
  deviceGuid: string,
  copies: DemoCopy[],
): Promise<{ matched: number; unmatched: number }> {
  const unmatchedTimes = Array.from({ length: Math.round(copies.length * DEMO_ORG_UNMATCHED_SHARE) }, () =>
    scanTimeOnDay(randomDaysAgo(DEMO_ORG_HISTORY_DAYS)),
  );
  const rows = [
    ...copies.map((copy) => ({
      scanId: copy.guid,
      orgId,
      outcome: SCAN_OUTCOME_MATCHED,
      matchPercent: roundCents(copy.isUnreviewed ? randomBetween(78, 86) : randomBetween(88, 99)),
      hasAlternatives: copy.isUnreviewed,
      scannedByUserId: ownerUserId,
      deviceGuid,
      scannedAt: copy.createdAt,
      createdAt: copy.createdAt,
    })),
    ...unmatchedTimes.map((scannedAt) => ({
      scanId: randomUUID(),
      orgId,
      outcome: SCAN_OUTCOME_UNMATCHED,
      matchPercent: null,
      hasAlternatives: false,
      scannedByUserId: ownerUserId,
      deviceGuid,
      scannedAt,
      createdAt: scannedAt,
    })),
  ];
  await insertInBatches(rows, (batch) => tx.insert(scanStats).values(batch));

  const usageByDay = new Map<string, { scanCount: number; unmatchedScanCount: number }>();
  for (const copy of copies) {
    const usage = usageByDay.get(utcDay(copy.createdAt)) ?? { scanCount: 0, unmatchedScanCount: 0 };
    usage.scanCount += 1;
    usageByDay.set(utcDay(copy.createdAt), usage);
  }
  for (const scannedAt of unmatchedTimes) {
    const usage = usageByDay.get(utcDay(scannedAt)) ?? { scanCount: 0, unmatchedScanCount: 0 };
    usage.unmatchedScanCount += 1;
    usageByDay.set(utcDay(scannedAt), usage);
  }
  await insertInBatches([...usageByDay], (batch) =>
    tx.insert(orgDailyScanUsage).values(batch.map(([day, usage]) => ({ orgId, day, ...usage }))),
  );
  return { matched: copies.length, unmatched: unmatchedTimes.length };
}

async function writeSellConfigAndReprice(tx: Transaction, orgId: string): Promise<number> {
  const sellConfig: SellPriceConfig = toSellPriceConfig({
    rules: DEMO_ORG_PRICING_RULES,
    fallbackRule: DEMO_ORG_FALLBACK_PRICING_RULE,
    autoRepriceAfterPriceSync: true,
    rulesUpdatedAt: startOfUtcDay(20).toISOString(),
    lastRepricedAt: null,
  });
  if (sellConfig.rules.length !== DEMO_ORG_PRICING_RULES.length) fail("A demo pricing rule failed validation.");
  await tx.insert(orgSettings).values({ orgId, priceSource: DEMO_ORG_PRICE_SOURCE, sellConfig });
  await logActivity(userAuditRecorder(tx, orgId, null), {
    action: "business.settings",
    summary: null,
    details: null,
    occurredAt: startOfUtcDay(20),
  });
  const audit = automaticAuditRecorder(tx, orgId);
  const summary = await runReprice(tx, orgId, await loadOrgPricing(tx, orgId), await loadSellPriceConfig(tx, orgId), {}, {
    apply: true,
    onlyUnpriced: false,
    changeSource: "autoReprice",
    audit,
  });
  if (summary.changedCount > 0) {
    await logActivity(audit, {
      action: "cards.repriced",
      summary: `${summary.changedCount}`,
      details: {
        count: summary.changedCount,
        totalBefore: summary.totalBefore,
        totalAfter: summary.totalAfter,
        currency: summary.currency,
        isAutomatic: true,
      },
    });
  }
  return summary.changedCount;
}

function orderLineFor(copy: DemoCopy, byProductId: boolean, lineIndex: number): OrderLineInput {
  const card = copy.choice.card;
  const raw = (card.raw ?? {}) as { cardmarket_id?: number };
  const tcgplayerProductId = card.tcgplayerId ? Number(card.tcgplayerId) : null;
  if (byProductId && lineIndex % 3 === 0 && raw.cardmarket_id) {
    return { name: "", quantity: 1, unitPrice: roundCents(copy.price), cardmarketProductId: raw.cardmarket_id };
  }
  if (byProductId && tcgplayerProductId) {
    return { name: "", quantity: 1, unitPrice: roundCents(copy.price), tcgplayerProductId };
  }
  return {
    name: card.name,
    setCode: card.set ?? null,
    quantity: 1,
    unitPrice: roundCents(copy.price),
    condition: copy.condition,
    isFoil: copy.foilType != null,
  };
}

async function createOrders(tx: Transaction, orgId: string, ownerUserId: string, copies: DemoCopy[]): Promise<Set<string>> {
  const usedGuids = new Set<string>();
  const usedCardIds = new Set<string>();
  const available = shuffled(
    copies.filter((copy) => copy.collectionKey === "magicSingles" && !copy.isStillInBin && !copy.isUnreviewed && copy.price >= 1),
  );
  const audit = userAuditRecorder(tx, orgId, ownerUserId);
  for (const [orderIndex, order] of DEMO_ORG_ORDERS.entries()) {
    const picked: DemoCopy[] = [];
    for (const copy of available) {
      if (picked.length === order.lines) break;
      if (usedCardIds.has(copy.choice.card.id)) continue;
      usedCardIds.add(copy.choice.card.id);
      picked.push(copy);
    }
    const lineInputs = picked.map((copy, index) => orderLineFor(copy, order.byProductId, index));
    const productNames = await loadOrderLineProductNames(lineInputs);
    const lines = withOrderLineNames(await allocateOrderLines(tx, orgId, null, lineInputs), productNames);
    for (const line of lines) for (const guid of line.allocations) usedGuids.add(guid);
    const createdAt = new Date(now.getTime() - (orderIndex * 5 + 3) * ONE_HOUR_MS);
    const [row] = await tx
      .insert(fulfilmentOrders)
      .values({
        orgId,
        name: order.name,
        source: order.source,
        lines,
        createdByUserId: ownerUserId,
        assignedToUserId: order.isAssignedToOwner ? ownerUserId : null,
        assignedAt: order.isAssignedToOwner ? new Date(createdAt.getTime() + ONE_HOUR_MS) : null,
        createdAt,
        updatedAt: createdAt,
      })
      .returning({ guid: fulfilmentOrders.guid });
    await logActivity(audit, {
      action: "order.created",
      summary: order.name,
      details: { orderGuid: row.guid, lines: lines.length, quantity: lines.reduce((sum, line) => sum + line.quantity, 0) },
      occurredAt: createdAt,
    });
  }
  return usedGuids;
}

async function createCardSales(
  tx: Transaction,
  orgId: string,
  ownerUserId: string,
  choices: { collectionKey: DemoCollectionKey; choice: CatalogChoice }[],
): Promise<number> {
  const rows = Array.from({ length: DEMO_ORG_CARD_SALES }, () => {
    const { collectionKey, choice } = pickWeighted(choices, (entry) => 1 / Math.sqrt(1 + (entry.choice.card.price ?? 1)));
    const card = choice.card;
    const marketPrice = card.price ?? card.priceFoil ?? 0;
    const soldAt = scanTimeOnDay(randomDaysAgo(DEMO_ORG_SALES_DAYS));
    return {
      cardId: card.id,
      cardName: card.name,
      setCode: card.set ?? null,
      collectorNumber: card.collectorNumber ?? null,
      isFoil: false,
      condition: demoCondition(),
      salePrice: roundCents(marketPrice * randomBetween(DEMO_ORG_SALE_MARKUP.min, DEMO_ORG_SALE_MARKUP.max)),
      acquisitionCost: roundCents(marketPrice * randomBetween(DEMO_ORG_COST_SHARE.min, DEMO_ORG_COST_SHARE.max)),
      currency: DEMO_ORG_CURRENCY,
      collectionName: DEMO_ORG_COLLECTIONS[collectionKey].name,
      salesChannel: RESERVATION_PICK_SALES_CHANNEL,
      soldThrough: "reservation" satisfies SaleChannel,
      soldByUserId: ownerUserId,
      soldAt,
      orgId,
      createdAt: soldAt,
    };
  });
  await insertInBatches(rows, (batch) => tx.insert(cardSales).values(batch));
  return rows.length;
}

function wantedCardOf(copy: DemoCopy): TradeOfferWantedCard {
  const card = copy.choice.card;
  return {
    scanId: copy.guid,
    gameKey: copy.gameKey,
    name: card.name,
    setCode: card.set ?? "",
    setName: card.setName ?? "",
    collectorNumber: card.collectorNumber ?? "",
    imageUrl: card.image?.small ?? null,
    condition: copy.condition,
    isFoil: copy.foilType != null,
    foilType: copy.foilType,
    priceAtTrade: roundCents(copy.price),
  };
}

function offeredCardOf(choice: CatalogChoice): TradeOfferOfferedCard {
  const card = choice.card;
  return {
    gameKey: "mtg",
    lang: "en",
    cardId: card.id,
    name: card.name,
    setCode: card.set ?? "",
    setName: card.setName ?? "",
    collectorNumber: card.collectorNumber ?? "",
    imageUrl: card.image?.small ?? null,
    quantity: 1,
    condition: demoCondition(),
    isFoil: false,
  };
}

async function createTrades(
  tx: Transaction,
  orgId: string,
  ownerUserId: string,
  singles: { id: number; guid: string },
  copies: DemoCopy[],
  heldGuids: Set<string>,
  mtgChoices: CatalogChoice[],
): Promise<number> {
  await issueShareLink(tx, userAuditRecorder(tx, orgId, ownerUserId), {
    orgId,
    kind: "collection",
    subjectId: singles.id,
    subjectGuid: singles.guid,
    subjectVersion: 0,
    purpose: "trade",
    showsPrices: true,
    showsScans: false,
    requiresGuestContact: true,
    requiresGuestAccount: false,
    expiresInMinutes: DEMO_ORG_TRADE_LINK_DAYS * MINUTES_PER_DAY,
    createdByUserId: ownerUserId,
    label: DEMO_ORG_TRADE_LINK_LABEL,
  });
  const wantable = shuffled(
    copies.filter(
      (copy) => copy.collectionKey === "magicSingles" && !copy.isStillInBin && !heldGuids.has(copy.guid) && copy.price >= 3,
    ),
  );
  let wantedOffset = 0;
  for (const [index, offer] of DEMO_ORG_TRADE_OFFERS.entries()) {
    const wantedCopies = wantable.slice(wantedOffset, wantedOffset + offer.wanted);
    wantedOffset += offer.wanted;
    const wantedCards = wantedCopies.map((copy) =>
      offer.status === "accepted" ? { ...wantedCardOf(copy), scanId: randomUUID() } : wantedCardOf(copy),
    );
    const createdAt = offer.daysAgo === 0 ? new Date(now.getTime() - 2 * ONE_HOUR_MS) : scanTimeOnDay(offer.daysAgo);
    const isClosed = offer.status !== "pending";
    await tx.insert(tradeOffers).values({
      orgId,
      linkKind: "collection",
      collectionId: singles.id,
      guestName: offer.guestName,
      guestContact: offer.guestContact,
      guestNote: offer.note,
      guestKeyHash: hashGuestKey(`demo-guest-${index}`),
      wantedCards,
      offeredCards: Array.from({ length: offer.offered }, () => offeredCardOf(pickOne(mtgChoices))),
      offeredCashAmount: offer.cash,
      offeredCashCurrency: offer.cash == null ? null : DEMO_ORG_CURRENCY,
      status: offer.status,
      respondedAt: isClosed ? new Date(createdAt.getTime() + 3 * ONE_HOUR_MS) : null,
      respondedByUserId: isClosed ? ownerUserId : null,
      createdAt,
    });
  }
  return DEMO_ORG_TRADE_OFFERS.length;
}

async function writeValueHistory(
  tx: Transaction,
  orgId: string,
  copies: DemoCopy[],
  collectionIds: Map<DemoCollectionKey, { guid: string }>,
): Promise<number> {
  const inventoryRows: (typeof orgInventorySnapshots.$inferInsert)[] = [];
  const collectionRows: (typeof collectionValueSnapshots.$inferInsert)[] = [];
  for (let daysAgo = DEMO_ORG_VALUE_HISTORY_DAYS; daysAgo >= 1; daysAgo--) {
    const dayEnd = startOfUtcDay(daysAgo - 1).getTime();
    const progress = 1 - daysAgo / DEMO_ORG_VALUE_HISTORY_DAYS;
    const drift =
      DEMO_ORG_VALUE_DRIFT.start +
      (1 - DEMO_ORG_VALUE_DRIFT.start) * progress +
      randomBetween(-DEMO_ORG_VALUE_DRIFT.noise, DEMO_ORG_VALUE_DRIFT.noise);
    const existing = copies.filter((copy) => copy.createdAt.getTime() < dayEnd);
    const day = utcDay(startOfUtcDay(daysAgo));
    inventoryRows.push({
      orgId,
      day,
      cardCount: existing.length,
      marketValue: roundCents(existing.reduce((sum, copy) => sum + copy.price, 0) * drift),
      costBasis: roundCents(existing.reduce((sum, copy) => sum + copy.acquisitionCost, 0)),
      currency: DEMO_ORG_CURRENCY,
    });
    for (const [key, collection] of collectionIds) {
      const inCollection = existing.filter((copy) => copy.collectionKey === key);
      collectionRows.push({
        orgId,
        collectionGuid: collection.guid,
        day,
        cardCount: inCollection.length,
        marketValue: roundCents(inCollection.reduce((sum, copy) => sum + copy.price, 0) * drift),
        currency: DEMO_ORG_CURRENCY,
      });
    }
  }
  await insertInBatches(inventoryRows, (batch) => tx.insert(orgInventorySnapshots).values(batch));
  await insertInBatches(collectionRows, (batch) => tx.insert(collectionValueSnapshots).values(batch));
  return inventoryRows.length;
}

function printPlan(copies: DemoCopy[]): void {
  for (const key of Object.keys(DEMO_ORG_COLLECTIONS) as DemoCollectionKey[]) {
    const inCollection = copies.filter((copy) => copy.collectionKey === key);
    const binCounts = new Map<string, number>();
    for (const copy of inCollection) {
      const label = `bin ${copy.binNumber ?? "none"} (${copy.routeReason?.kind ?? "no reason"})`;
      binCounts.set(label, (binCounts.get(label) ?? 0) + 1);
    }
    const value = roundCents(inCollection.reduce((sum, copy) => sum + copy.price, 0));
    const foils = inCollection.filter((copy) => copy.foilType != null).length;
    console.log(`${DEMO_ORG_COLLECTIONS[key].name}: ${inCollection.length} copies, ${foils} foil, value ${value} ${DEMO_ORG_CURRENCY}`);
    console.log(`  ${[...binCounts].sort().map(([label, count]) => `${label}: ${count}`).join(", ")}`);
  }
  console.log(`Still in bins: ${copies.filter((copy) => copy.isStillInBin).length}, unreviewed: ${copies.filter((copy) => copy.isUnreviewed).length}`);
}

async function main() {
  const orgName = values["org-name"]!;
  const ownerEmail = values["owner-email"];
  if (values.apply && !ownerEmail) fail("Pass --owner-email <email> with --apply.");

  console.log(`Database host: ${new URL(process.env.DATABASE_URL ?? "postgres://unset").host}`);
  console.log(`Organization name: ${orgName}`);

  const demoOrg = ownerEmail ? await findDemoOrg(ownerEmail, orgName) : null;
  if (demoOrg) console.log(`Organization id: ${demoOrg.orgId}`);
  else console.log("No --owner-email: skipping the organization lookup.");

  if (values["only-price-warnings"]) {
    if (!values.apply || !demoOrg) {
      console.log("Dry run: nothing written. Add --owner-email <email> --apply to add the price warnings.");
      return;
    }
    const warningCount = await db.transaction((tx) => createDemoPriceWarnings(tx, demoOrg.orgId));
    await enableFeatureFlags(demoOrg.orgId, ["priceWarnings"]);
    console.log(`Price warnings: ${warningCount}`);
    console.log("The running API caches feature flags: clear caches on the admin Caches page, or restart it.");
    return;
  }

  const mtg = await loadCatalogByNames("mtg", DEMO_ORG_MTG_NAMES);
  const pokemon = await loadCatalogByNames("pokemon", DEMO_ORG_POKEMON_NAMES);
  const bulk = await loadBulkCatalog();
  console.log(`Catalog: ${mtg.choices.length} Magic singles, ${pokemon.choices.length} Pokémon singles, ${bulk.length} bulk cards.`);
  if (mtg.missing.length > 0) console.log(`Magic names not found: ${mtg.missing.join(", ")}`);
  if (pokemon.missing.length > 0) console.log(`Pokémon names not found: ${pokemon.missing.join(", ")}`);
  if (mtg.choices.length === 0 || pokemon.choices.length === 0 || bulk.length === 0) {
    fail("The catalog is missing cards for the demo. Sync Magic and Pokémon first.");
  }

  const gamesByKey = new Map<DemoGameKey, DemoGame>([
    ["mtg", await loadDemoGame("mtg")],
    ["pokemon", await loadDemoGame("pokemon")],
  ]);
  const routing = buildRouting(gamesByKey);
  const singlesWeight = (choice: CatalogChoice) => 1 / Math.sqrt(1 + (choice.card.price ?? choice.card.priceFoil ?? 1));
  const copies = [
    ...buildCopies("magicSingles", mtg.choices, DEMO_ORG_COLLECTIONS.magicSingles.copies, singlesWeight),
    ...buildCopies("pokemonSingles", pokemon.choices, DEMO_ORG_COLLECTIONS.pokemonSingles.copies, singlesWeight),
    ...buildCopies("magicBulk", bulk, DEMO_ORG_COLLECTIONS.magicBulk.copies, () => 1),
  ];
  placeIntakeLots(copies);
  routeCopies(copies, routing);
  markUnreviewedCopies(copies);
  printPlan(copies);

  if (!values.apply || !demoOrg) {
    console.log("Dry run: nothing written. Add --owner-email <email> --apply to wipe and rebuild the organization.");
    return;
  }

  const { orgId, ownerUserId } = demoOrg;

  console.log("Wiping the organization's data...");
  await wipeOrg(orgId);
  if (isBillingEnabled()) {
    await db.insert(orgBilling).values({ orgId, plan: "business" });
    console.log("Plan: business (no Stripe subscription).");
  }
  const changedFlags = await enableFeatureFlags(orgId);

  const counts = await db.transaction(async (tx) => {
    const device = await getOrCreateDevice(tx, orgId);
    const setupCompletedAt = startOfUtcDay(DEMO_ORG_HISTORY_DAYS);
    await createPresets(tx, orgId, routing);
    const collectionIds = await createCollections(tx, orgId, gamesByKey);

    const intakeLotIds = await createIntakeLots(tx, orgId, ownerUserId, collectionIds.get("magicSingles")!.id, copies);
    await insertCopies(tx, orgId, ownerUserId, device.id, copies, collectionIds, intakeLotIds);
    await tx
      .update(devices)
      .set({
        name: DEMO_ORG_DEVICE_NAME,
        moduleCount: DEMO_ORG_MODULE_COUNT,
        setupCompletedAt,
        cardsSorted: copies.length,
        createdAt: setupCompletedAt,
      })
      .where(eq(devices.id, device.id));
    const locations = await createStorage(tx, orgId, copies);
    const scans = await writeScanHistory(tx, orgId, ownerUserId, device.guid!, copies);
    const repriced = await writeSellConfigAndReprice(tx, orgId);
    const priceWarnings = await createDemoPriceWarnings(tx, orgId);
    const heldGuids = await createOrders(tx, orgId, ownerUserId, copies);
    const sales = await createCardSales(tx, orgId, ownerUserId, [
      ...mtg.choices.map((choice) => ({ collectionKey: "magicSingles" as const, choice })),
      ...pokemon.choices.map((choice) => ({ collectionKey: "pokemonSingles" as const, choice })),
    ]);
    const trades = await createTrades(
      tx,
      orgId,
      ownerUserId,
      collectionIds.get("magicSingles")!,
      copies,
      heldGuids,
      mtg.choices,
    );
    const valueDays = await writeValueHistory(tx, orgId, copies, collectionIds);
    return {
      collections: collectionIds.size,
      cards: copies.length,
      cardsStillInBins: copies.filter((copy) => copy.isStillInBin).length,
      unreviewedCards: copies.filter((copy) => copy.isUnreviewed).length,
      storageLocations: locations,
      presets: routing.size,
      intakeLots: intakeLotIds.length,
      matchedScans: scans.matched,
      unmatchedScans: scans.unmatched,
      cardsRepriced: repriced,
      priceWarnings,
      openPicks: DEMO_ORG_ORDERS.length,
      cardSales: sales,
      tradeOffers: trades,
      valueHistoryDays: valueDays,
    };
  });

  const reviewScanPhotos = await attachReviewScanPhotos(orgId, copies);

  console.log("Created:");
  for (const [table, count] of Object.entries({ ...counts, reviewScanPhotos })) console.log(`  ${table}: ${count}`);
  console.log(changedFlags.length > 0 ? `Feature flags turned on for this organization: ${changedFlags.join(", ")}` : "Feature flags: no changes.");
  console.log("");
  console.log("Put this in the root .env so tutorials and store images use this organization:");
  console.log(`TUTORIAL_ORG_ID=${orgId}`);
  console.log("");
  console.log("The running API caches plans and feature flags: clear caches on the admin Caches page, or restart it.");
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
