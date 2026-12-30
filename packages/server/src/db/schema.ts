import { CARD_SEARCH_FIELDS } from "../lib/constants/collections";
import type { RecordedWebhookEvent } from "../lib/interfaces/webhooks";
import type { CardPriceDetails } from "../lib/interfaces/card-prices";
import type { BulkJobPlan, BulkJobTotals } from "../lib/interfaces/bulk-jobs";
import type { AuditActor } from "../lib/interfaces/audit";
import {
  REPACK_UNIQUE_BY_PRINTING,
  type AdminFeatureHighlightSlideInput,
  type BulkJob,
  type CardMarketplaceListings,
  type MarketplaceActivities,
  type MarketplaceKey,
  type CardStatsAggregate,
  type PrintingMarkGroups,
  type CsvImportMapping,
  type FoilLightingExposureProfile,
  type OrderSortList,
  EMPTY_ORG_EVENT_DETAILS,
  type OrgEventDetails,
  type OrgEventKind,
  type OrgEventRepeats,
  type OrgProfileContact,
  type OrgProfileLink,
  type OrgCustomDomainDnsRecord,
  type OrgCustomDomainStatus,
} from "@magic-vault/shared";
import { sql, type SQL } from "drizzle-orm";
import { authenticatedRole, crudPolicy } from "drizzle-orm/neon/rls";
import {
  boolean,
  customType,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgPolicy,
  pgRole,
  pgTable,
  primaryKey,
  real,
  serial,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm/relations";

const vector = customType<{ data: number[]; driverData: string }>({
  dataType() {
    return "vector(128)";
  },
  toDriver(value: number[]): string {
    return JSON.stringify(value);
  },
  fromDriver(value: string): number[] {
    return JSON.parse(value);
  },
});

const claimedOrgIdSql = sql.raw(
  `(SELECT current_setting('request.jwt.claims', true)::json ->> 'org_id')`,
);

const claimedUserIdSql = sql.raw(
  `(SELECT current_setting('request.jwt.claims', true)::json ->> 'sub')`,
);

const orgRls = (orgId: any) =>
  sql`(${orgId} = ${claimedOrgIdSql}) AND (SELECT auth_is_org_member(current_setting('request.jwt.claims', true)::json ->> 'org_id'))`;

export const apiServiceRole = pgRole("api_service").existing();

const apiServiceRead = (using: ReturnType<typeof sql>) =>
  pgPolicy("api-service-policy-select", {
    as: "permissive",
    for: "select",
    to: apiServiceRole,
    using,
  });

const apiServiceOrgRead = (orgId: any) =>
  apiServiceRead(
    sql`${orgId} = ${claimedOrgIdSql}`,
  );

const apiServiceOrgWrite = (orgId: any) => {
  const ownOrg = sql`${orgId} = ${claimedOrgIdSql}`;
  return [
    pgPolicy("api-service-policy-update", {
      as: "permissive",
      for: "update",
      to: apiServiceRole,
      using: ownOrg,
      withCheck: ownOrg,
    }),
    pgPolicy("api-service-policy-delete", {
      as: "permissive",
      for: "delete",
      to: apiServiceRole,
      using: ownOrg,
    }),
  ];
};

const apiServiceOrgInsert = (orgId: any) =>
  pgPolicy("api-service-policy-insert", {
    as: "permissive",
    for: "insert",
    to: apiServiceRole,
    withCheck: sql`${orgId} = ${claimedOrgIdSql}`,
  });

export const cardImageVectors = pgTable(
  "cards",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    cardId: text("card_id").notNull(),
    gameKey: text("game_key").notNull().default("mtg"),
    lang: text("lang").notNull().default("en"),
    name: text("name").notNull(),
    setCode: text("set_code").notNull(),
    collectorNumber: text("collector_number"),
    embedding: vector("embedding").notNull(),
    backEmbedding: vector("back_embedding"),
    data: jsonb("data"),
    setName: text("set_name"),
    rarity: text("rarity"),
    colorIdentity: jsonb("color_identity").$type<string[]>(),
    searchText: text("search_text"),
    imageSmall: text("image_small"),
    printingMarkGroups: jsonb("printing_mark_groups").$type<PrintingMarkGroups>(),
    printingMarkVersion: smallint("printing_mark_version"),
    embeddingVersion: smallint("embedding_version").notNull().default(0),
    sourceDataHash: text("source_data_hash"),
    isRarePrinting: boolean("is_rare_printing"),
    isPromoPrinting: boolean("is_promo_printing"),
    printedLanguageCode: boolean("printed_language_code"),
    printedSetTotal: integer("printed_set_total"),
    playPokemonStamp: boolean("play_pokemon_stamp"),
    isExcludedFromMatching: boolean("is_excluded_from_matching"),
    matchFlagsFingerprint: integer("match_flags_fingerprint"),
    matchFlagsSourceUpdatedAt: timestamp("match_flags_source_updated_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("cards_game_lang_card_idx").on(
      table.gameKey,
      table.lang,
      table.cardId,
    ),
    index("cards_back_embedding_hnsw")
      .using("hnsw", table.backEmbedding.op("vector_cosine_ops"))
      .where(sql`${table.backEmbedding} IS NOT NULL`),
    index("cards_name_trgm_idx").using("gin", table.name.op("gin_trgm_ops")),
    index("cards_game_lang_name_idx").on(table.gameKey, table.lang, table.name),
    index("cards_collector_number_idx").on(
      table.gameKey,
      table.lang,
      sql`lower(${table.collectorNumber})`,
    ),
    index("cards_collector_number_unpadded_idx").on(
      table.gameKey,
      table.lang,
      sql`ltrim(lower(${table.collectorNumber}), '0')`,
    ),
    index("cards_set_code_lower_idx").on(
      table.gameKey,
      table.lang,
      sql`lower(${table.setCode})`,
    ),
    index("cards_set_list_idx")
      .on(table.gameKey, table.lang, table.setCode, table.setName)
      .where(sql`${table.data} IS NOT NULL`),
    crudPolicy({
      role: authenticatedRole,
      read: true,
      modify: false,
    }),
    apiServiceRead(sql`true`),
  ],
).enableRLS();

export const printingMarkReferences = pgTable(
  "printing_mark_references",
  {
    id: serial().primaryKey(),
    gameKey: text("game_key").notNull(),
    regionKey: text("region_key").notNull(),
    groupKey: text("group_key").notNull(),
    cardCount: integer("card_count").notNull(),
    sums: real("sums").array().notNull(),
    squares: real("squares").array().notNull(),
    version: smallint("version").notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("printing_mark_references_group_idx").on(
      table.gameKey,
      table.regionKey,
      table.groupKey,
    ),
    crudPolicy({
      role: authenticatedRole,
      read: true,
      modify: false,
    }),
  ],
).enableRLS();

export const cardCatalogImports = pgTable(
  "card_catalog_imports",
  {
    id: serial().primaryKey(),
    gameKey: text("game_key").notNull(),
    lang: text("lang").notNull(),
    fileSha256: text("file_sha256").notNull(),
    cardCount: integer("card_count").notNull(),
    importedAt: timestamp("imported_at").defaultNow().notNull(),
  },
  (table) => [
    unique("card_catalog_imports_game_lang_idx").on(table.gameKey, table.lang),
  ],
).enableRLS();

export const games = pgTable(
  "games",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    key: text("key").notNull(),
    name: text("name").notNull(),
    fieldDefinitions: jsonb("field_definitions").notNull(),
    foilTypes: jsonb("foil_types").notNull().default([]),
    apiDocsUrl: text("api_docs_url"),
    cardThickness: doublePrecision("card_thickness"),
    deprecatedDefaultFields: jsonb("deprecated_default_fields").notNull().default([]),
    cardBackEmbedding: vector("card_back_embedding"),
    cardBackRotatedEmbedding: vector("card_back_rotated_embedding"),
    cardBackEmbeddingVersion: smallint("card_back_embedding_version"),
    cardBackImage: text("card_back_image"),
    isActive: boolean("is_active").notNull().default(true),
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("games_key_idx")
      .on(table.key)
      .where(sql`${table.isDeleted} = false`),
    unique("games_guid_idx").on(table.guid),
    crudPolicy({
      role: authenticatedRole,
      read: true,
      modify: false,
    }),
    apiServiceRead(sql`true`),
  ],
).enableRLS();

export const announcements = pgTable(
  "announcements",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    severity: text("severity").notNull().default("info"),
    message: text("message").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    showOnLanding: boolean("show_on_landing").notNull().default(false),
    isDeploy: boolean("is_deploy").notNull().default(false),
    link: text("link"),
    startsAt: timestamp("starts_at"),
    endsAt: timestamp("ends_at"),
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("announcements_guid_idx").on(table.guid),
    crudPolicy({
      role: authenticatedRole,
      read: true,
      modify: false,
    }),
  ],
).enableRLS();

export const featureHighlights = pgTable(
  "feature_highlights",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    isPublished: boolean("is_published").notNull().default(false),
    publishedAt: timestamp("published_at").defaultNow().notNull(),
    slides: jsonb("slides").$type<AdminFeatureHighlightSlideInput[]>().notNull(),
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("feature_highlights_guid_idx").on(table.guid),
    crudPolicy({
      role: authenticatedRole,
      read: true,
      modify: false,
    }),
  ],
).enableRLS();

export const organizationMembershipGrants = pgTable(
  "organization_membership_grants",
  {
    userId: text("user_id").notNull(),
    orgId: text("org_id").notNull(),
    grantedAt: timestamp("granted_at").defaultNow().notNull(),
  },
  (table) => [
    primaryKey({
      name: "organization_membership_grants_user_org_pk",
      columns: [table.userId, table.orgId],
    }),
    index("organization_membership_grants_org_idx").on(table.orgId),
  ],
).enableRLS();

export const featureHighlightViews = pgTable(
  "feature_highlight_views",
  {
    userId: text("user_id").notNull(),
    highlightId: text("highlight_id").notNull(),
    seenAt: timestamp("seen_at").defaultNow().notNull(),
  },
  (table) => [
    primaryKey({
      name: "feature_highlight_views_user_highlight_pk",
      columns: [table.userId, table.highlightId],
    }),
    crudPolicy({
      role: authenticatedRole,
      read: sql`${table.userId} = ${claimedUserIdSql}`,
      modify: sql`${table.userId} = ${claimedUserIdSql}`,
    }),
  ],
).enableRLS();

export const autoRepriceAlertViews = pgTable(
  "auto_reprice_alert_views",
  {
    userId: text("user_id").notNull(),
    orgId: text("org_id").notNull(),
    seenRepricedAt: timestamp("seen_repriced_at").notNull(),
  },
  (table) => [
    primaryKey({
      name: "auto_reprice_alert_views_user_org_pk",
      columns: [table.userId, table.orgId],
    }),
    crudPolicy({
      role: authenticatedRole,
      read: sql`${table.userId} = ${claimedUserIdSql}`,
      modify: sql`${table.userId} = ${claimedUserIdSql}`,
    }),
  ],
).enableRLS();

export const cardPriceWatches = pgTable(
  "card_price_watches",
  {
    collectionCardId: integer("collection_card_id")
      .primaryKey()
      .references(() => collectionCards.id, { onDelete: "cascade" }),
    orgId: text("org_id").notNull(),
    pricedAs: text("priced_as").notNull(),
    currency: text("currency").notNull(),
    reviewedPrice: doublePrecision("reviewed_price"),
    currentPrice: doublePrecision("current_price"),
    reviewedSellPrice: doublePrecision("reviewed_sell_price"),
    currentSellPrice: doublePrecision("current_sell_price"),
    warnedAt: timestamp("warned_at"),
  },
  (table) => [
    index("card_price_watches_org_warned_idx").on(table.orgId, table.warnedAt),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const heldCardPrices = pgTable(
  "held_card_prices",
  {
    collectionCardId: integer("collection_card_id")
      .primaryKey()
      .references(() => collectionCards.id, { onDelete: "cascade" }),
    orgId: text("org_id").notNull(),
    currency: text("currency").notNull(),
    previousPrice: doublePrecision("previous_price").notNull(),
    nextPrice: doublePrecision("next_price").notNull(),
    ruleId: text("rule_id").notNull(),
    ruleLimit: text("rule_limit"),
    heldAt: timestamp("held_at").notNull(),
  },
  (table) => [
    index("held_card_prices_org_idx").on(table.orgId),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const lookingForCards = pgTable(
  "looking_for_cards",
  {
    id: serial().primaryKey(),
    orgId: text("org_id").notNull(),
    gameKey: text("game_key").notNull(),
    lang: text("lang").notNull(),
    cardId: text("card_id").notNull(),
    position: integer("position").notNull(),
    mostWantedRank: smallint("most_wanted_rank"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    unique("looking_for_cards_org_card_idx").on(
      table.orgId,
      table.gameKey,
      table.lang,
      table.cardId,
    ),
    index("looking_for_cards_org_added_idx").on(table.orgId, table.createdAt),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const pushDevices = pgTable(
  "push_devices",
  {
    token: text("token").primaryKey(),
    userId: text("user_id").notNull(),
    platform: text("platform").notNull(),
    locale: text("locale").notNull(),
    kinds: text("kinds").array().notNull().default(sql`'{}'::text[]`),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("push_devices_user_idx").on(table.userId),
    crudPolicy({
      role: authenticatedRole,
      read: sql`${table.userId} = ${claimedUserIdSql}`,
      modify: sql`${table.userId} = ${claimedUserIdSql}`,
    }),
  ],
).enableRLS();

export const planSettings = pgTable(
  "plan_settings",
  {
    plan: text("plan").primaryKey(),
    features: jsonb("features").notNull().default({}),
    limits: jsonb("limits").notNull().default({}),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  () => [
    crudPolicy({
      role: authenticatedRole,
      read: true,
      modify: false,
    }),
  ],
).enableRLS();

export const binSets = pgTable(
  "bin_sets",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    isActive: boolean("is_active").notNull().default(false),
    gameId: integer("game_id").references(() => games.id),
    autoAssignField: text("auto_assign_field"),
    scanOnly: boolean("scan_only").notNull().default(false),
    scanOnlyBin: integer("scan_only_bin"),
    isRepackMode: boolean("is_repack_mode").notNull().default(false),
    repackSlots: jsonb("repack_slots").notNull().default([]),
    repackUniqueBy: text("repack_unique_by").default(REPACK_UNIQUE_BY_PRINTING),
    repackSiftRules: jsonb("repack_sift_rules"),
    repackMultiplePacks: boolean("repack_multiple_packs").notNull().default(false),
    repackAllowedDuplicates: integer("repack_allowed_duplicates").notNull().default(0),
    isAlphabetMode: boolean("is_alphabet_mode").notNull().default(false),
    alphabetPass: integer("alphabet_pass").notNull().default(0),
    alphabetPrefix: text("alphabet_prefix").notNull().default(""),
    alphabetIgnoredWords: text("alphabet_ignored_words").array().notNull().default(sql`'{}'::text[]`),
    isChaosMode: boolean("is_chaos_mode").notNull().default(false),
    chaosBinSize: integer("chaos_bin_size"),
    isOrderSortMode: boolean("is_order_sort_mode").notNull().default(false),
    orderSort: jsonb("order_sort").$type<OrderSortList>(),
    orderSortConditions: text("order_sort_conditions").array().notNull().default(sql`'{}'::text[]`),
    orderSortPath: integer("order_sort_path").array().notNull().default(sql`'{}'::integer[]`),
    orderSortStepStartedAt: timestamp("order_sort_step_started_at"),
    skipSaving: boolean("skip_saving").notNull().default(false),
    isResortMode: boolean("is_resort_mode").notNull().default(false),
    resortStartedAt: timestamp("resort_started_at"),
    matchGameKeys: text("match_game_keys").array().notNull().default(sql`'{}'::text[]`),
    fillStorageLocationIds: integer("fill_storage_location_ids")
      .array()
      .notNull()
      .default(sql`'{}'::integer[]`),
    fillStorageLocationBins: jsonb("fill_storage_location_bins")
      .$type<Record<string, number | number[]>>()
      .notNull()
      .default({}),
    orgId: text("org_id").notNull(),
    isDeleted: boolean("is_deleted").notNull().default(false),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("bin_sets_guid_idx").on(table.guid),
    index("bin_sets_org_game_idx").on(table.orgId, table.gameId),

    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const presetWorkflows = pgTable(
  "preset_workflows",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    name: text("name").notNull(),
    gameId: integer("game_id").references(() => games.id),
    isActive: boolean("is_active").notNull().default(false),
    activeStepGuid: uuid("active_step_guid"),
    orgId: text("org_id").notNull(),
    isDeleted: boolean("is_deleted").notNull().default(false),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("preset_workflows_guid_idx").on(table.guid),
    index("preset_workflows_org_game_idx").on(table.orgId, table.gameId),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const presetWorkflowSteps = pgTable(
  "preset_workflow_steps",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    workflowId: integer("workflow_id")
      .notNull()
      .references(() => presetWorkflows.id),
    position: integer("position").notNull().default(0),
    presetGuid: uuid("preset_guid").notNull(),
    isResortMode: boolean("is_resort_mode").notNull().default(true),
    orgId: text("org_id").notNull(),
    isDeleted: boolean("is_deleted").notNull().default(false),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("preset_workflow_steps_guid_idx").on(table.guid),
    index("preset_workflow_steps_workflow_idx").on(table.workflowId),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const devices = pgTable(
  "devices",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    orgId: text("org_id").notNull(),
    name: text("name").notNull().default("Card Sorter"),
    hardwareId: text("hardware_id"),
    scanCoverage: integer("scan_coverage"),
    scanOffsetX: integer("scan_offset_x"),
    scanOffsetY: integer("scan_offset_y"),
    captureSettleDelayMs: integer("capture_settle_delay_ms"),
    captureStillCardTimeoutMs: integer("capture_still_card_timeout_ms"),
    matchesNeeded: integer("matches_needed"),
    feederStopPulse: integer("feeder_stop_pulse"),
    checkBothOrientations: boolean("check_both_orientations"),
    flipCamera: boolean("flip_camera").notNull().default(false),
    moduleCount: integer("module_count").notNull().default(3),
    channelLayout: text("channel_layout"),
    setupCompletedAt: timestamp("setup_completed_at"),
    pipelinedFeed: boolean("pipelined_feed").notNull().default(true),
    overlappingRoutes: boolean("overlapping_routes").notNull().default(false),
    autoConnect: boolean("auto_connect").notNull().default(false),
    testOnConnect: boolean("test_on_connect").notNull().default(true),
    ledBrightness: integer("led_brightness"),
    foilLightingSettings: jsonb("foil_lighting_settings"),
    sorterLinkTokenHash: text("sorter_link_token_hash"),
    cardsSorted: integer("cards_sorted").notNull().default(0),
    cardsAtLastService: integer("cards_at_last_service").notNull().default(0),
    maintenanceIntervalCards: integer("maintenance_interval_cards"),
    lastServicedAt: timestamp("last_serviced_at"),
    maintenanceAlertSentAt: timestamp("maintenance_alert_sent_at"),
    lastSeenAt: timestamp("last_seen_at"),
    isDeleted: boolean("is_deleted").notNull().default(false),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("devices_org_hardware_idx")
      .on(table.orgId, table.hardwareId)
      .where(sql`${table.isDeleted} = false`),
    uniqueIndex("devices_sorter_link_token_idx")
      .on(table.sorterLinkTokenHash)
      .where(sql`${table.sorterLinkTokenHash} IS NOT NULL`),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const foilLightingCalibrationCards = pgTable(
  "foil_lighting_calibration_cards",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom().notNull(),
    orgId: text("org_id").notNull(),
    deviceId: integer("device_id")
      .notNull()
      .references(() => devices.id),
    cardNumber: integer("card_number").notNull(),
    isFoil: boolean("is_foil").notNull(),
    isRemoved: boolean("is_removed").notNull().default(false),
    thumbnailUrl: text("thumbnail_url"),
    profilesByCameraExposure: jsonb("profiles_by_camera_exposure")
      .$type<FoilLightingExposureProfile[]>()
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("foil_lighting_calibration_cards_guid_idx").on(table.guid),
    index("foil_lighting_calibration_cards_device_idx").on(table.deviceId),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const piHosts = pgTable(
  "pi_hosts",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom().notNull(),
    orgId: text("org_id").notNull(),
    name: text("name").notNull(),
    tokenHash: text("token_hash"),
    pairedBy: text("paired_by").notNull(),
    pairedAt: timestamp("paired_at").defaultNow().notNull(),
    lastSeenAt: timestamp("last_seen_at"),
    activeScanUserId: text("active_scan_user_id"),
    activeScanStartedAt: timestamp("active_scan_started_at"),
    sorterHardwareId: text("sorter_hardware_id"),
    revokedAt: timestamp("revoked_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("pi_hosts_guid_idx").on(table.guid),
    uniqueIndex("pi_hosts_token_hash_idx")
      .on(table.tokenHash)
      .where(sql`${table.tokenHash} IS NOT NULL`),
    index("pi_hosts_org_idx").on(table.orgId),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const piHostPairings = pgTable(
  "pi_host_pairings",
  {
    id: serial().primaryKey(),
    code: text("code").notNull(),
    pollSecretHash: text("poll_secret_hash").notNull(),
    hostName: text("host_name").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    piHostId: integer("pi_host_id"),
    claimedAt: timestamp("claimed_at"),
    tokenDeliveredAt: timestamp("token_delivered_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("pi_host_pairings_code_idx").on(table.code)],
).enableRLS();

export const piHostSetupCodes = pgTable(
  "pi_host_setup_codes",
  {
    id: serial().primaryKey(),
    orgId: text("org_id").notNull(),
    codeHash: text("code_hash").notNull(),
    hostName: text("host_name").notNull(),
    createdBy: text("created_by").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    usedAt: timestamp("used_at"),
    installIdHash: text("install_id_hash"),
    piHostId: integer("pi_host_id"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("pi_host_setup_codes_code_hash_idx").on(table.codeHash),
    index("pi_host_setup_codes_org_idx").on(table.orgId),
  ],
).enableRLS();

export const bins = pgTable(
  "bins",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    rules: jsonb("rules").notNull(),
    isCatchAll: boolean("is_catch_all").notNull().default(false),
    isOverride: boolean("is_override").notNull().default(false),
    overridePriority: integer("override_priority"),
    lowMatchPercent: doublePrecision("low_match_percent"),
    binNumber: integer("bin_number").notNull(),
    binSet: integer("bin_set")
      .notNull()
      .references(() => binSets.id),
    maxCopies: integer("max_copies"),
    maxCopiesBy: text("max_copies_by"),
    maxCards: integer("max_cards"),
    overflowBin: integer("overflow_bin"),
    isDisabled: boolean("is_disabled").notNull().default(false),
    pickList: jsonb("pick_list"),
    repackPriority: integer("repack_priority"),
    claimedStorageLocationId: integer("claimed_storage_location_id").references(
      (): AnyPgColumn => storageLocations.id,
      { onDelete: "set null" },
    ),
    emptyIntoCollectionId: integer("empty_into_collection_id").references(
      (): AnyPgColumn => collections.id,
      { onDelete: "set null" },
    ),
    orgId: text("org_id").notNull(),
    isDeleted: boolean("is_deleted").notNull().default(false),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("bins_guid_idx").on(table.guid),
    index("bins_bin_set_number_idx").on(table.binSet, table.binNumber),
    index("bins_org_bin_number_live_idx")
      .on(table.orgId, table.binNumber)
      .where(sql`${table.isDeleted} = false`),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const binRoutes = pgTable(
  "bin_routes",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    binNumber: integer("bin_number").notNull(),
    module: integer("module").notNull(),
    direction: text("direction").notNull(),
    orgId: text("org_id").notNull(),
    deviceId: integer("device_id")
      .notNull()
      .references(() => devices.id),
    isDeleted: boolean("is_deleted").notNull().default(false),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("bin_routes_device_bin_idx").on(table.deviceId, table.binNumber),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const binHeights = pgTable(
  "bin_heights",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    binNumber: integer("bin_number").notNull(),
    height: doublePrecision("height").notNull(),
    orgId: text("org_id").notNull(),
    deviceId: integer("device_id")
      .notNull()
      .references(() => devices.id),
    isDeleted: boolean("is_deleted").notNull().default(false),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("bin_heights_device_bin_idx").on(table.deviceId, table.binNumber),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const moduleConfigs = pgTable(
  "module_configs",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    moduleNumber: integer("module_number").notNull(),
    orgId: text("org_id").notNull(),
    deviceId: integer("device_id")
      .notNull()
      .references(() => devices.id),
    bottomClosed: integer("bottom_closed").notNull().default(102),
    bottomOpen: integer("bottom_open").notNull().default(307),
    paddleClosed: integer("paddle_closed").notNull().default(150),
    paddleOpen: integer("paddle_open").notNull().default(307),
    pusherLeft: integer("pusher_left").notNull().default(150),
    pusherNeutral: integer("pusher_neutral").notNull().default(307),
    pusherRight: integer("pusher_right").notNull().default(460),
    pusherHoldDuration: integer("pusher_hold_duration").notNull().default(150),
    paddleCloseDelay: integer("paddle_close_delay").notNull().default(150),
    paddleOpenDelay: integer("paddle_open_delay").notNull().default(300),
    cardSettleDelay: integer("card_settle_delay").notNull().default(300),
    isDeleted: boolean("is_deleted").notNull().default(false),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("module_configs_device_module_idx").on(
      table.deviceId,
      table.moduleNumber,
    ),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const feederConfigs = pgTable(
  "feeder_configs",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    orgId: text("org_id").notNull(),
    deviceId: integer("device_id")
      .notNull()
      .references(() => devices.id),
    speed: integer("speed").notNull().default(400),
    duration: integer("duration").notNull().default(3000),
    pulseDuration: integer("pulse_duration").notNull().default(80),
    pauseDuration: integer("pause_duration").notNull().default(50),
    settleDuration: integer("settle_duration").notNull().default(150),
    reverseSpeed: integer("reverse_speed").notNull().default(333),
    reverseDuration: integer("reverse_duration").notNull().default(0),
    feedRetryCount: integer("feed_retry_count").notNull().default(1),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("feeder_configs_device_idx").on(table.deviceId),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const collections = pgTable(
  "collections",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    name: text("name").notNull(),
    isActive: boolean("is_active").notNull().default(false),
    gameId: integer("game_id").references(() => games.id),
    lang: text("lang").notNull().default("en"),
    matchAllLanguages: boolean("match_all_languages").notNull().default(false),
    matchLanguages: text("match_languages").array().notNull().default(sql`'{}'::text[]`),
    sortsByGame: boolean("sorts_by_game").notNull().default(false),
    isPrivate: boolean("is_private").notNull().default(false),
    orgId: text("org_id").notNull(),
    discordScanChannelId: text("discord_scan_channel_id"),
    discordScanThreadId: text("discord_scan_thread_id"),
    discordErrorChannelId: text("discord_error_channel_id"),
    discordErrorThreadId: text("discord_error_thread_id"),
    monitorLinkVersion: integer("monitor_link_version").notNull().default(0),
    isDeleted: boolean("is_deleted").notNull().default(false),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("collections_guid_idx").on(table.guid),
    index("collections_org_idx").on(table.orgId),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
    apiServiceOrgRead(table.orgId),
    apiServiceOrgInsert(table.orgId),
  ],
).enableRLS();

export const storageLocations = pgTable(
  "storage_locations",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    name: text("name").notNull(),
    orgId: text("org_id").notNull(),
    shareLinkVersion: integer("share_link_version").notNull().default(0),
    labelShortCode: text("label_short_code"),
    capacity: integer("capacity"),
    batchSize: integer("batch_size"),
    isPrivate: boolean("is_private").notNull().default(false),
    isDeleted: boolean("is_deleted").notNull().default(false),
    deletedAt: timestamp("deleted_at"),
    lastUsedAt: timestamp("last_used_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("storage_locations_guid_idx").on(table.guid),
    unique("storage_locations_label_short_code_idx").on(table.labelShortCode),
    uniqueIndex("storage_locations_org_name_idx")
      .on(table.orgId, table.name)
      .where(sql`${table.isDeleted} = false`),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
    apiServiceOrgRead(table.orgId),
  ],
).enableRLS();

export const intakeLots = pgTable(
  "intake_lots",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    collectionId: integer("collection_id")
      .notNull()
      .references(() => collections.id),
    ownsCollection: boolean("owns_collection").notNull().default(false),
    sourceType: text("source_type").notNull().default("customer"),
    destinationLocationId: integer("destination_location_id"),
    customerName: text("customer_name").notNull(),
    customerContact: text("customer_contact"),
    notes: text("notes"),
    status: text("status").notNull().default("open"),
    payoutMethod: text("payout_method"),
    marketTotal: doublePrecision("market_total"),
    cashOffer: doublePrecision("cash_offer"),
    creditOffer: doublePrecision("credit_offer"),
    paidTotal: doublePrecision("paid_total"),
    currency: text("currency"),
    cardCount: integer("card_count"),
    createdByUserId: text("created_by_user_id"),
    closedByUserId: text("closed_by_user_id"),
    acceptedAt: timestamp("accepted_at"),
    closedAt: timestamp("closed_at"),
    orgId: text("org_id").notNull(),
    isDeleted: boolean("is_deleted").notNull().default(false),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("intake_lots_guid_idx").on(table.guid),
    index("intake_lots_org_idx").on(table.orgId, table.createdAt),
    uniqueIndex("intake_lots_open_collection_idx")
      .on(table.collectionId)
      .where(sql`${table.status} = 'open' AND ${table.isDeleted} = false`),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
    apiServiceOrgRead(table.orgId),
  ],
).enableRLS();

export const bulkJobs = pgTable(
  "bulk_jobs",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom().notNull(),
    orgId: text("org_id").notNull(),
    kind: text("kind").notNull(),
    subjectGuid: uuid("subject_guid").notNull(),
    subjectName: text("subject_name").notNull(),
    targetGuid: uuid("target_guid"),
    targetName: text("target_name"),
    plan: jsonb("plan").$type<BulkJobPlan>().notNull(),
    actor: jsonb("actor").$type<AuditActor>().notNull(),
    processedCount: integer("processed_count").notNull().default(0),
    totalCount: integer("total_count").notNull(),
    totals: jsonb("totals").$type<BulkJobTotals>(),
    serverUrl: text("server_url"),
    status: text("status").notNull().default("running"),
    failedAt: timestamp("failed_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("bulk_jobs_guid_idx").on(table.guid),
    index("bulk_jobs_org_idx").on(table.orgId),
    index("bulk_jobs_subject_idx").on(table.subjectGuid),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const bulkJobNotices = pgTable(
  "bulk_job_notices",
  {
    jobGuid: uuid("job_guid").primaryKey(),
    orgId: text("org_id").notNull(),
    userId: text("user_id").notNull(),
    job: jsonb("job").$type<BulkJob>().notNull(),
    finishedAt: timestamp("finished_at").defaultNow().notNull(),
  },
  (table) => [
    index("bulk_job_notices_user_org_idx").on(table.userId, table.orgId),
    crudPolicy({
      role: authenticatedRole,
      read: sql`${table.userId} = ${claimedUserIdSql}`,
      modify: sql`${table.userId} = ${claimedUserIdSql}`,
    }),
  ],
).enableRLS();

export const collectionCards = pgTable(
  "collection_cards",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    collectionId: integer("collection_id")
      .notNull()
      .references(() => collections.id, { onDelete: "cascade" }),
    cardId: text("card_id").notNull(),
    card: jsonb("card").notNull(),
    cardLang: text("card_lang").generatedAlwaysAs(
      (): SQL => sql`${collectionCards.card} ->> 'lang'`,
    ),
    cardName: text("card_name").generatedAlwaysAs(
      (): SQL => sql`${collectionCards.card} ->> 'name'`,
    ),
    cardSet: text("card_set").generatedAlwaysAs(
      (): SQL => sql`${collectionCards.card} ->> 'set'`,
    ),
    cardSetName: text("card_set_name").generatedAlwaysAs(
      (): SQL => sql`${collectionCards.card} ->> 'setName'`,
    ),
    cardRarity: text("card_rarity").generatedAlwaysAs(
      (): SQL => sql`${collectionCards.card} ->> 'rarity'`,
    ),
    cardColorIdentity: jsonb("card_color_identity").generatedAlwaysAs(
      (): SQL =>
        sql`CASE WHEN jsonb_typeof(${collectionCards.card} -> 'colorIdentity') = 'array' THEN ${collectionCards.card} -> 'colorIdentity' ELSE '[]'::jsonb END`,
    ),
    cardSearchText: text("card_search_text").generatedAlwaysAs(
      (): SQL =>
        sql`lower(${sql.join(
          CARD_SEARCH_FIELDS.map(
            (key) =>
              sql`COALESCE(${collectionCards.card} ->> ${sql.raw(`'${key}'`)}, '')`,
          ),
          sql` || chr(10) || `,
        )})`,
    ),
    cardImageSmall: text("card_image_small").generatedAlwaysAs(
      (): SQL => sql`${collectionCards.card} -> 'image' ->> 'small'`,
    ),
    cardCollectorNumber: text("card_collector_number").generatedAlwaysAs(
      (): SQL => sql`${collectionCards.card} ->> 'collectorNumber'`,
    ),
    cardSavedPrice: doublePrecision("card_saved_price").generatedAlwaysAs(
      (): SQL =>
        sql`CASE WHEN jsonb_typeof(${collectionCards.card} -> 'price') = 'number' THEN (${collectionCards.card} ->> 'price')::float8 END`,
    ),
    cardSavedPriceFoil: doublePrecision("card_saved_price_foil").generatedAlwaysAs(
      (): SQL =>
        sql`CASE WHEN jsonb_typeof(${collectionCards.card} -> 'priceFoil') = 'number' THEN (${collectionCards.card} ->> 'priceFoil')::float8 END`,
    ),
    cardSavedPriceEur: doublePrecision("card_saved_price_eur").generatedAlwaysAs(
      (): SQL =>
        sql`CASE WHEN jsonb_typeof(${collectionCards.card} -> 'priceEur') = 'number' THEN (${collectionCards.card} ->> 'priceEur')::float8 END`,
    ),
    cardSavedPriceEurFoil: doublePrecision("card_saved_price_eur_foil").generatedAlwaysAs(
      (): SQL =>
        sql`CASE WHEN jsonb_typeof(${collectionCards.card} -> 'priceEurFoil') = 'number' THEN (${collectionCards.card} ->> 'priceEurFoil')::float8 END`,
    ),
    cardSavedPriceCardKingdom: doublePrecision("card_saved_price_card_kingdom").generatedAlwaysAs(
      (): SQL =>
        sql`CASE WHEN jsonb_typeof(${collectionCards.card} -> 'priceCardKingdom') = 'number' THEN (${collectionCards.card} ->> 'priceCardKingdom')::float8 END`,
    ),
    cardSavedPriceCardKingdomFoil: doublePrecision("card_saved_price_card_kingdom_foil").generatedAlwaysAs(
      (): SQL =>
        sql`CASE WHEN jsonb_typeof(${collectionCards.card} -> 'priceCardKingdomFoil') = 'number' THEN (${collectionCards.card} ->> 'priceCardKingdomFoil')::float8 END`,
    ),
    scannedAt: timestamp("scanned_at").notNull(),
    binNumber: integer("bin_number"),
    binEmptiedAt: timestamp("bin_emptied_at"),
    startsStorageBatch: boolean("starts_storage_batch").notNull().default(false),
    capturedImageDataUrl: text("captured_image_data_url"),
    capturedImageKey: text("captured_image_key"),
    capturedBackImageDataUrl: text("captured_back_image_data_url"),
    capturedBackImageKey: text("captured_back_image_key"),
    isFoil: boolean("is_foil").notNull().default(false),
    foilType: text("foil_type"),
    stamp: text("stamp"),
    condition: text("condition").notNull().default("NM"),
    cardmarketCondition: text("cardmarket_condition"),
    language: text("language"),
    isDownloaded: boolean("is_downloaded").notNull().default(false),
    alternativeMatches: jsonb("alternative_matches"),
    hasAlternativeMatches: boolean("has_alternative_matches").generatedAlwaysAs(
      (): SQL =>
        sql`COALESCE(jsonb_typeof(${collectionCards.alternativeMatches}) = 'array' AND jsonb_array_length(${collectionCards.alternativeMatches}) > 0, false)`,
    ),
    isCorrected: boolean("is_corrected").notNull().default(false),
    lowConfidenceMatch: boolean("low_confidence_match").notNull().default(false),
    routeReason: jsonb("route_reason"),
    isReviewed: boolean("is_reviewed").notNull().default(false),
    isAutoReviewed: boolean("is_auto_reviewed").notNull().default(false),
    diagnostics: jsonb("diagnostics"),
    locationId: integer("location_id").references(() => storageLocations.id, {
      onDelete: "set null",
    }),
    locationPosition: integer("location_position"),
    scannedByUserId: text("scanned_by_user_id"),
    scannedByDeviceId: integer("scanned_by_device_id").references(
      () => devices.id,
      { onDelete: "set null" },
    ),
    intakeLotId: integer("intake_lot_id").references(() => intakeLots.id, {
      onDelete: "set null",
    }),
    acquisitionCost: doublePrecision("acquisition_cost"),
    acquisitionCurrency: text("acquisition_currency"),
    sellMarkupPercent: doublePrecision("sell_markup_percent"),
    sellPriceFixed: doublePrecision("sell_price_fixed"),
    sellPriceCurrency: text("sell_price_currency"),
    ruleSellPrice: doublePrecision("rule_sell_price"),
    ruleSellCurrency: text("rule_sell_currency"),
    ruleSellRuleId: text("rule_sell_rule_id"),
    ruleSellLimit: text("rule_sell_limit"),
    rulePricedAt: timestamp("rule_priced_at"),
    readyToListAt: timestamp("ready_to_list_at"),
    marketplaceListings: jsonb("marketplace_listings")
      .$type<CardMarketplaceListings>()
      .notNull()
      .default({}),
    tcgplayerSentPrice: doublePrecision("tcgplayer_sent_price"),
    tcgplayerPriceSentAt: timestamp("tcgplayer_price_sent_at"),
    marketplaceSentPrices: jsonb("marketplace_sent_prices").$type<Partial<Record<MarketplaceKey, number>>>().notNull().default({}),
    intakeOffer: doublePrecision("intake_offer"),
    intakeOfferCurrency: text("intake_offer_currency"),
    acquiredAt: timestamp("acquired_at"),
    orgId: text("org_id").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("collection_cards_guid_idx").on(table.guid),
    index("collection_cards_intake_lot_idx").on(table.intakeLotId),
    index("collection_cards_org_updated_idx").on(
      table.orgId,
      table.updatedAt,
      table.id,
      table.collectionId,
    ),
    index("collection_cards_location_idx").on(
      table.locationId,
      table.locationPosition,
    ),
    index("collection_cards_collection_scanned_idx").on(
      table.collectionId,
      table.scannedAt,
    ),
    index("collection_cards_unreviewed_photo_scanned_idx")
      .on(
        table.scannedAt,
        table.collectionId,
        table.guid,
        table.lowConfidenceMatch,
      )
      .where(
        sql`${table.isReviewed} = false AND (${table.capturedImageKey} IS NOT NULL OR ${table.capturedImageDataUrl} IS NOT NULL)`,
      ),
    index("collection_cards_card_id_idx").on(table.cardId),
    index("collection_cards_collection_unreviewed_idx")
      .on(table.collectionId)
      .where(sql`${table.isReviewed} = false`),
    index("collection_cards_org_created_idx").on(table.orgId, table.createdAt),
    index("collection_cards_org_id_idx").on(table.orgId, table.id, table.collectionId),
    index("collection_cards_inventory_group_idx").on(
      table.collectionId,
      table.cardId,
      table.cardLang,
      table.isFoil,
      table.foilType,
      table.stamp,
      table.condition,
      table.language,
      table.cardSavedPrice,
      table.cardSavedPriceFoil,
      table.cardSavedPriceEur,
      table.cardSavedPriceEurFoil,
      table.cardSavedPriceCardKingdom,
      table.cardSavedPriceCardKingdomFoil,
      table.intakeLotId,
      table.orgId,
      table.createdAt,
      table.isCorrected,
      table.lowConfidenceMatch,
      table.hasAlternativeMatches,
      table.isReviewed,
      table.acquisitionCost,
      table.acquisitionCurrency,
    ),
    index("collection_cards_needs_review_idx")
      .on(table.collectionId, table.scannedAt)
      .where(
        sql`${table.isReviewed} = false AND (${table.lowConfidenceMatch} OR ${table.hasAlternativeMatches}) AND ${table.isCorrected} = false`,
      ),
    index("collection_cards_org_unpriced_idx")
      .on(table.orgId, table.id)
      .where(sql`${table.rulePricedAt} IS NULL`),
    index("collection_cards_org_marketplace_listed_idx")
      .on(table.orgId)
      .where(sql`${table.marketplaceListings} <> '{}'::jsonb`),
    index("collection_cards_card_name_trgm_idx").using(
      "gin",
      sql`lower(${table.cardName}) gin_trgm_ops`,
    ),
    index("collection_cards_collection_card_idx").on(
      table.collectionId,
      table.cardId,
    ),
    index("collection_cards_org_card_name_idx").on(
      table.orgId,
      sql`lower(${table.cardName})`,
    ),
    index("collection_cards_org_card_front_name_idx").on(
      table.orgId,
      sql`lower(split_part(${table.cardName}, ' // ', 1))`,
    ),
    index("collection_cards_collection_bin_scanned_idx").on(
      table.collectionId,
      table.binNumber,
      table.scannedAt,
    ),
    index("collection_cards_collection_bin_unemptied_idx")
      .on(table.collectionId, table.binNumber)
      .where(sql`${table.binEmptiedAt} IS NULL`),
    index("collection_cards_org_bin_emptied_idx").on(
      table.orgId,
      table.binNumber,
      table.binEmptiedAt,
    ),
    index("collection_cards_collection_bin_emptied_idx").on(
      table.collectionId,
      table.binNumber,
      table.binEmptiedAt,
    ),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
    apiServiceOrgRead(table.orgId),
    ...apiServiceOrgWrite(table.orgId),
  ],
).enableRLS();

export const collectionCardStats = pgTable("collection_card_stats", {
  collectionId: integer("collection_id")
    .primaryKey()
    .references(() => collections.id, { onDelete: "cascade" }),
  stats: jsonb("stats").$type<CardStatsAggregate>().notNull(),
  pricingKey: text("pricing_key").notNull(),
  computeStartedAt: timestamp("compute_started_at", {
    withTimezone: true,
  }).notNull(),
  computeDurationMs: integer("compute_duration_ms").notNull(),
}).enableRLS();

export const collectionCardStatsDirty = pgTable(
  "collection_card_stats_dirty",
  {
    id: serial().primaryKey(),
    collectionId: integer("collection_id").notNull(),
    markedAt: timestamp("marked_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("collection_card_stats_dirty_collection_idx").on(table.collectionId),
  ],
).enableRLS();

export const orgCardStats = pgTable(
  "org_card_stats",
  {
    orgId: text("org_id").notNull(),
    variant: text("variant").notNull(),
    payload: jsonb("payload").notNull(),
    pricingKey: text("pricing_key").notNull(),
    day: text("day").notNull(),
    computeStartedAt: timestamp("compute_started_at", {
      withTimezone: true,
    }).notNull(),
    invalidatedAt: timestamp("invalidated_at", { withTimezone: true }),
    computeDurationMs: integer("compute_duration_ms").notNull(),
  },
  (table) => [primaryKey({ columns: [table.orgId, table.variant] })],
).enableRLS();

export const orgCardStatsDirty = pgTable(
  "org_card_stats_dirty",
  {
    id: serial().primaryKey(),
    orgId: text("org_id").notNull(),
    markedAt: timestamp("marked_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("org_card_stats_dirty_org_idx").on(table.orgId)],
).enableRLS();

export const orgApiKeys = pgTable(
  "org_api_keys",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom().notNull(),
    orgId: text("org_id").notNull(),
    name: text("name").notNull(),
    keyPrefix: text("key_prefix").notNull(),
    keyHash: text("key_hash").notNull(),
    scope: text("scope").notNull().default("read"),
    createdBy: text("created_by").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    lastUsedAt: timestamp("last_used_at"),
    revokedAt: timestamp("revoked_at"),
  },
  (table) => [
    unique("org_api_keys_guid_idx").on(table.guid),
    unique("org_api_keys_hash_idx").on(table.keyHash),
    index("org_api_keys_org_idx").on(table.orgId),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const webhookEndpoints = pgTable(
  "webhook_endpoints",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom().notNull(),
    orgId: text("org_id").notNull(),
    url: text("url").notNull(),
    description: text("description"),
    events: jsonb("events").$type<string[]>().notNull().default([]),
    secret: text("secret").notNull(),
    createdBy: text("created_by").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
    disabledAt: timestamp("disabled_at"),
    disabledReason: text("disabled_reason"),
    lastDeliveryAt: timestamp("last_delivery_at"),
    lastStatus: integer("last_status"),
    lastError: text("last_error"),
    consecutiveFailures: integer("consecutive_failures").notNull().default(0),
  },
  (table) => [
    unique("webhook_endpoints_guid_idx").on(table.guid),
    index("webhook_endpoints_org_idx").on(table.orgId),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const webhookDeliveries = pgTable(
  "webhook_deliveries",
  {
    id: serial().primaryKey(),
    endpointId: integer("endpoint_id")
      .notNull()
      .references(() => webhookEndpoints.id, { onDelete: "cascade" }),
    eventId: uuid("event_id").notNull(),
    type: text("type").notNull(),
    body: text("body").notNull(),
    attempt: integer("attempt").notNull().default(0),
    nextAttemptAt: timestamp("next_attempt_at").defaultNow().notNull(),
    lockedUntil: timestamp("locked_until"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("webhook_deliveries_next_attempt_idx").on(table.nextAttemptAt),
  ],
).enableRLS();

export const webhookEvents = pgTable(
  "webhook_events",
  {
    id: serial().primaryKey(),
    orgId: text("org_id").notNull(),
    event: jsonb("event").$type<RecordedWebhookEvent>().notNull(),
    attempt: integer("attempt").notNull().default(0),
    nextAttemptAt: timestamp("next_attempt_at").defaultNow().notNull(),
    lockedUntil: timestamp("locked_until"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("webhook_events_next_attempt_idx").on(table.nextAttemptAt),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const importTemplates = pgTable(
  "import_templates",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom().notNull(),
    orgId: text("org_id").notNull(),
    name: text("name").notNull(),
    type: text("type").notNull(),
    mapping: jsonb("mapping").$type<CsvImportMapping>().notNull(),
    isDeleted: boolean("is_deleted").notNull().default(false),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("import_templates_guid_idx").on(table.guid),
    uniqueIndex("import_templates_org_type_name_idx")
      .on(table.orgId, table.type, sql`lower(${table.name})`)
      .where(sql`${table.isDeleted} = false`),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const tradeOffers = pgTable(
  "trade_offers",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom().notNull(),
    orgId: text("org_id").notNull(),
    linkKind: text("link_kind").notNull(),
    collectionId: integer("collection_id"),
    storageLocationId: integer("storage_location_id"),
    shopCatalogId: integer("shop_catalog_id"),
    guestName: text("guest_name").notNull(),
    guestContact: text("guest_contact").notNull(),
    guestNote: text("guest_note"),
    guestKeyHash: text("guest_key_hash").notNull(),
    guestUserId: text("guest_user_id"),
    wantedCards: jsonb("wanted_cards").notNull(),
    offeredCards: jsonb("offered_cards").notNull(),
    offeredCashAmount: doublePrecision("offered_cash_amount"),
    offeredCashCurrency: text("offered_cash_currency"),
    givenCashAmount: doublePrecision("given_cash_amount"),
    givenCashCurrency: text("given_cash_currency"),
    status: text("status").notNull().default("pending"),
    respondedAt: timestamp("responded_at"),
    respondedByUserId: text("responded_by_user_id"),
    remainingPickScanIds: text("remaining_pick_scan_ids").array(),
    fulfilmentOrderId: integer("fulfilment_order_id"),
    statusMessagedAt: timestamp("status_messaged_at"),
    offeredCardsAddedAt: timestamp("offered_cards_added_at"),
    counterWantedCards: jsonb("counter_wanted_cards"),
    counterOfferedCards: jsonb("counter_offered_cards"),
    counterOfferedCashAmount: doublePrecision("counter_offered_cash_amount"),
    counterOfferedCashCurrency: text("counter_offered_cash_currency"),
    counterGivenCashAmount: doublePrecision("counter_given_cash_amount"),
    counterGivenCashCurrency: text("counter_given_cash_currency"),
    counterNote: text("counter_note"),
    counterRemovesWantedCardsWhenPicked: boolean("counter_removes_wanted_cards_when_picked").default(false).notNull(),
    counterCreatesPick: boolean("counter_creates_pick").default(false).notNull(),
    counterPickName: text("counter_pick_name"),
    counteredAt: timestamp("countered_at"),
    counteredByUserId: text("countered_by_user_id"),
    declineAlertSeenAt: timestamp("decline_alert_seen_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    unique("trade_offers_guid_idx").on(table.guid),
    index("trade_offers_unmessaged_status_idx")
      .on(table.orgId)
      .where(sql`${table.statusMessagedAt} IS NULL AND ${table.respondedAt} IS NOT NULL AND ${table.guestUserId} IS NOT NULL`),
    index("trade_offers_org_status_idx").on(table.orgId, table.status),
    index("trade_offers_org_created_idx").on(table.orgId, table.createdAt),
    index("trade_offers_guest_idx").on(table.guestKeyHash),
    index("trade_offers_guest_user_idx").on(table.guestUserId, table.createdAt),
    index("trade_offers_fulfilment_order_idx").on(table.fulfilmentOrderId),
    index("trade_offers_shop_catalog_idx").on(table.shopCatalogId),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
    apiServiceOrgRead(table.orgId),
  ],
).enableRLS();

export const shareLinks = pgTable(
  "share_links",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom().notNull(),
    orgId: text("org_id").notNull(),
    linkKind: text("link_kind").notNull(),
    collectionId: integer("collection_id"),
    storageLocationId: integer("storage_location_id"),
    collectionCardId: integer("collection_card_id"),
    subjectGuid: uuid("subject_guid").notNull(),
    subjectVersion: integer("subject_version").notNull(),
    purpose: text("purpose").notNull(),
    showsPrices: boolean("shows_prices").notNull(),
    showsScans: boolean("shows_scans").notNull().default(true),
    showsStats: boolean("shows_stats").notNull().default(true),
    requiresGuestContact: boolean("requires_guest_contact").notNull().default(true),
    requiresGuestAccount: boolean("requires_guest_account").notNull().default(false),
    isPublic: boolean("is_public").notNull().default(false),
    issuedAt: timestamp("issued_at").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdByUserId: text("created_by_user_id").notNull(),
    revokedAt: timestamp("revoked_at"),
    shortCode: text("short_code").notNull(),
    shortDomain: text("short_domain"),
    label: text("label"),
  },
  (table) => [
    unique("share_links_guid_idx").on(table.guid),
    unique("share_links_short_code_idx").on(table.shortCode),
    index("share_links_org_expires_idx").on(table.orgId, table.expiresAt),
    index("share_links_subject_idx").on(table.subjectGuid),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const shopCatalogs = pgTable(
  "shop_catalogs",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom().notNull(),
    name: text("name").notNull(),
    orgId: text("org_id").notNull(),
    collectionIds: integer("collection_ids").array().notNull().default(sql`'{}'::integer[]`),
    storageLocationIds: integer("storage_location_ids")
      .array()
      .notNull()
      .default(sql`'{}'::integer[]`),
    showsPrices: boolean("shows_prices").notNull().default(true),
    showsScans: boolean("shows_scans").notNull().default(true),
    isPublic: boolean("is_public").notNull().default(false),
    allowsReservations: boolean("allows_reservations").notNull().default(false),
    reservationsRequireAccount: boolean("reservations_require_account").notNull().default(false),
    acceptsTradeOffers: boolean("accepts_trade_offers").notNull().default(false),
    isKiosk: boolean("is_kiosk").notNull().default(false),
    reservationHoldDays: integer("reservation_hold_days").notNull().default(3),
    reservationPolicy: text("reservation_policy").notNull().default(""),
    shareLinkVersion: integer("share_link_version").notNull().default(0),
    shortCode: text("short_code").notNull(),
    shortDomain: text("short_domain"),
    isDeleted: boolean("is_deleted").notNull().default(false),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("shop_catalogs_guid_idx").on(table.guid),
    unique("shop_catalogs_short_code_idx").on(table.shortCode),
    index("shop_catalogs_org_idx").on(table.orgId),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const orgProfiles = pgTable(
  "org_profiles",
  {
    id: serial().primaryKey(),
    orgId: text("org_id").notNull(),
    handle: text("handle").notNull(),
    subdomain: text("subdomain"),
    displayName: text("display_name").notNull(),
    bio: text("bio").notNull().default(""),
    contact: jsonb("contact")
      .$type<OrgProfileContact>()
      .notNull()
      .default(sql`'{"email":"","phone":"","address":""}'::jsonb`),
    links: jsonb("links").$type<OrgProfileLink[]>().notNull().default(sql`'[]'::jsonb`),
    showcaseCollectionCardIds: integer("showcase_collection_card_ids")
      .array()
      .notNull()
      .default(sql`'{}'::integer[]`),
    shopCatalogIds: integer("shop_catalog_ids").array().notNull().default(sql`'{}'::integer[]`),
    domainShopCatalogId: integer("domain_shop_catalog_id"),
    showsPrices: boolean("shows_prices").notNull().default(false),
    isPublished: boolean("is_published").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("org_profiles_org_idx").on(table.orgId),
    unique("org_profiles_handle_idx").on(table.handle),
    unique("org_profiles_subdomain_idx").on(table.subdomain),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const orgCustomDomains = pgTable(
  "org_custom_domains",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom().notNull(),
    orgId: text("org_id").notNull(),
    hostname: text("hostname").notNull(),
    providerId: text("provider_id").notNull(),
    status: text("status").$type<OrgCustomDomainStatus>().notNull().default("pending"),
    verificationRecords: jsonb("verification_records")
      .$type<OrgCustomDomainDnsRecord[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    checkedAt: timestamp("checked_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("org_custom_domains_guid_idx").on(table.guid),
    unique("org_custom_domains_hostname_idx").on(table.hostname),
    index("org_custom_domains_org_idx").on(table.orgId),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const cardReservations = pgTable(
  "card_reservations",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom().notNull(),
    orgId: text("org_id").notNull(),
    shopCatalogId: integer("shop_catalog_id").notNull(),
    requestGuid: uuid("request_guid").defaultRandom().notNull(),
    collectionCardId: integer("collection_card_id").notNull(),
    card: jsonb("card").notNull(),
    guestName: text("guest_name").notNull(),
    guestContact: text("guest_contact").notNull(),
    guestNote: text("guest_note"),
    guestKeyHash: text("guest_key_hash").notNull(),
    guestUserId: text("guest_user_id"),
    guestAlert: text("guest_alert"),
    guestAlertAt: timestamp("guest_alert_at"),
    status: text("status").notNull().default("waiting"),
    holdDays: integer("hold_days").notNull(),
    holdStartedAt: timestamp("hold_started_at"),
    holdExpiresAt: timestamp("hold_expires_at"),
    closedAt: timestamp("closed_at"),
    closedByUserId: text("closed_by_user_id"),
    fulfilmentOrderId: integer("fulfilment_order_id"),
    pulledAt: timestamp("pulled_at"),
    priceAtReservation: doublePrecision("price_at_reservation"),
    priceCurrency: text("price_currency"),
    guestAlertMessagedAt: timestamp("guest_alert_messaged_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    unique("card_reservations_guid_idx").on(table.guid),
    index("card_reservations_unmessaged_alert_idx")
      .on(table.orgId)
      .where(sql`${table.guestAlert} IS NOT NULL AND ${table.guestUserId} IS NOT NULL`),
    index("card_reservations_fulfilment_order_idx").on(table.fulfilmentOrderId),
    index("card_reservations_collection_card_idx").on(table.collectionCardId),
    index("card_reservations_org_active_idx")
      .on(table.orgId, table.collectionCardId)
      .where(sql`${table.status} IN ('waiting', 'ready')`),
    uniqueIndex("card_reservations_card_holder_idx")
      .on(table.collectionCardId)
      .where(sql`${table.status} = 'ready'`),
    index("card_reservations_org_closed_idx").on(table.orgId, table.closedAt),
    index("card_reservations_guest_idx").on(table.guestKeyHash),
    index("card_reservations_guest_user_idx").on(table.guestUserId, table.createdAt),
    index("card_reservations_org_request_idx").on(table.orgId, table.requestGuid),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
    apiServiceOrgRead(table.orgId),
  ],
).enableRLS();

export const blockedGuests = pgTable(
  "blocked_guests",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom().notNull(),
    orgId: text("org_id").notNull(),
    guestKeyHash: text("guest_key_hash").notNull(),
    guestUserId: text("guest_user_id"),
    guestName: text("guest_name").notNull(),
    createdByUserId: text("created_by_user_id"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    unique("blocked_guests_guid_idx").on(table.guid),
    uniqueIndex("blocked_guests_org_guest_key_idx").on(table.orgId, table.guestKeyHash),
    index("blocked_guests_org_guest_user_idx")
      .on(table.orgId, table.guestUserId)
      .where(sql`${table.guestUserId} IS NOT NULL`),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const contentReports = pgTable(
  "content_reports",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom().notNull(),
    orgId: text("org_id").notNull(),
    source: text("source").notNull(),
    sourceGuid: uuid("source_guid").notNull(),
    reason: text("reason").notNull(),
    details: text("details"),
    guestName: text("guest_name").notNull(),
    guestContact: text("guest_contact").notNull(),
    guestNote: text("guest_note"),
    guestKeyHash: text("guest_key_hash").notNull(),
    guestUserId: text("guest_user_id"),
    reportedByUserId: text("reported_by_user_id"),
    status: text("status").notNull().default("open"),
    resolvedAt: timestamp("resolved_at"),
    resolvedByUserId: text("resolved_by_user_id"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    unique("content_reports_guid_idx").on(table.guid),
    index("content_reports_status_created_idx").on(table.status, table.createdAt),
    index("content_reports_org_idx").on(table.orgId),
  ],
).enableRLS();

export const fulfilmentOrders = pgTable(
  "fulfilment_orders",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    name: text("name").notNull(),
    source: text("source").notNull().default("generic"),
    salesChannel: text("sales_channel"),
    status: text("status").notNull().default("open"),
    externalOrderId: text("external_order_id"),
    lines: jsonb("lines").notNull().default([]),
    orderBins: jsonb("order_bins").notNull().default({}),
    createdByUserId: text("created_by_user_id"),
    assignedToUserId: text("assigned_to_user_id"),
    assignedAt: timestamp("assigned_at"),
    closedByUserId: text("closed_by_user_id"),
    closedAt: timestamp("closed_at"),
    orgId: text("org_id").notNull(),
    isDeleted: boolean("is_deleted").notNull().default(false),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("fulfilment_orders_guid_idx").on(table.guid),
    index("fulfilment_orders_org_idx").on(table.orgId, table.createdAt),
    uniqueIndex("fulfilment_orders_external_order_idx")
      .on(table.orgId, table.source, table.externalOrderId)
      .where(sql`${table.externalOrderId} IS NOT NULL`),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
    apiServiceOrgRead(table.orgId),
  ],
).enableRLS();

export const cardSales = pgTable(
  "card_sales",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    orderId: integer("order_id"),
    salesChannel: text("sales_channel"),
    soldThrough: text("sold_through"),
    scanId: uuid("scan_id"),
    orderRef: text("order_ref"),
    cardId: text("card_id").notNull(),
    gameKey: text("game_key"),
    lang: text("lang"),
    language: text("language"),
    cardName: text("card_name").notNull(),
    setCode: text("set_code"),
    collectorNumber: text("collector_number"),
    isFoil: boolean("is_foil").notNull().default(false),
    condition: text("condition").notNull().default("NM"),
    cardmarketCondition: text("cardmarket_condition"),
    salePrice: doublePrecision("sale_price"),
    acquisitionCost: doublePrecision("acquisition_cost"),
    intakeLotId: integer("intake_lot_id"),
    currency: text("currency").notNull(),
    collectionName: text("collection_name"),
    soldByUserId: text("sold_by_user_id"),
    soldAt: timestamp("sold_at").defaultNow().notNull(),
    orgId: text("org_id").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    unique("card_sales_guid_idx").on(table.guid),
    index("card_sales_org_sold_idx").on(table.orgId, table.soldAt),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const deviceAlerts = pgTable(
  "device_alerts",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    deviceId: integer("device_id").references(() => devices.id, {
      onDelete: "set null",
    }),
    type: text("type").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    orgId: text("org_id").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    unique("device_alerts_guid_idx").on(table.guid),
    index("device_alerts_org_created_idx").on(table.orgId, table.createdAt),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: false,
    }),
  ],
).enableRLS();

export const accuracyChecks = pgTable(
  "accuracy_checks",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    collectionId: integer("collection_id")
      .notNull()
      .references(() => collections.id),
    intakeLotId: integer("intake_lot_id").references(() => intakeLots.id, {
      onDelete: "set null",
    }),
    sampleSize: integer("sample_size").notNull(),
    samples: jsonb("samples").notNull().default([]),
    status: text("status").notNull().default("open"),
    createdByUserId: text("created_by_user_id"),
    completedAt: timestamp("completed_at"),
    orgId: text("org_id").notNull(),
    isDeleted: boolean("is_deleted").notNull().default(false),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("accuracy_checks_guid_idx").on(table.guid),
    index("accuracy_checks_org_collection_idx").on(
      table.orgId,
      table.collectionId,
    ),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const orgInventorySnapshots = pgTable(
  "org_inventory_snapshots",
  {
    orgId: text("org_id").notNull(),
    day: date("day", { mode: "string" }).notNull(),
    cardCount: integer("card_count").notNull().default(0),
    marketValue: doublePrecision("market_value").notNull().default(0),
    costBasis: doublePrecision("cost_basis").notNull().default(0),
    currency: text("currency").notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.orgId, table.day] }),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: false,
    }),
  ],
).enableRLS();

export const collectionValueSnapshots = pgTable(
  "collection_value_snapshots",
  {
    orgId: text("org_id").notNull(),
    collectionGuid: uuid("collection_guid").notNull(),
    day: date("day", { mode: "string" }).notNull(),
    cardCount: integer("card_count").notNull().default(0),
    marketValue: doublePrecision("market_value").notNull().default(0),
    currency: text("currency").notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.collectionGuid, table.day] }),
    index("collection_value_snapshots_org_day_idx").on(table.orgId, table.day),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: false,
    }),
  ],
).enableRLS();

export const unmatchedCards = pgTable(
  "unmatched_cards",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    collectionId: integer("collection_id")
      .notNull()
      .references(() => collections.id, { onDelete: "cascade" }),
    capturedImageDataUrl: text("captured_image_data_url"),
    capturedImageKey: text("captured_image_key"),
    capturedBackImageDataUrl: text("captured_back_image_data_url"),
    capturedBackImageKey: text("captured_back_image_key"),
    scannedAt: timestamp("scanned_at").notNull(),
    binNumber: integer("bin_number"),
    binEmptiedAt: timestamp("bin_emptied_at"),
    startsStorageBatch: boolean("starts_storage_batch").notNull().default(false),
    diagnostics: jsonb("diagnostics"),
    embedding: vector("embedding"),
    scannedByUserId: text("scanned_by_user_id"),
    scannedByDeviceId: integer("scanned_by_device_id").references(
      () => devices.id,
      { onDelete: "set null" },
    ),
    isDeleted: boolean("is_deleted").notNull().default(false),
    deletedAt: timestamp("deleted_at"),
    orgId: text("org_id").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    unique("unmatched_cards_guid_idx").on(table.guid),
    index("unmatched_cards_collection_scanned_idx").on(
      table.collectionId,
      table.scannedAt,
    ),
    index("unmatched_cards_org_bin_emptied_idx").on(
      table.orgId,
      table.binNumber,
      table.binEmptiedAt,
    ),
    index("unmatched_cards_collection_bin_emptied_idx").on(
      table.collectionId,
      table.binNumber,
      table.binEmptiedAt,
    ),
    index("unmatched_cards_collection_bin_unemptied_idx")
      .on(table.collectionId, table.binNumber)
      .where(sql`${table.binEmptiedAt} IS NULL AND ${table.isDeleted} = false`),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const soundClips = pgTable(
  "sound_clips",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    name: text("name").notNull(),
    contentType: text("content_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    storageKey: text("storage_key"),
    dataUrl: text("data_url"),
    waveform: jsonb("waveform"),
    orgId: text("org_id"),
    isDeleted: boolean("is_deleted").notNull().default(false),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("sound_clips_guid_idx").on(table.guid),
    index("sound_clips_org_idx").on(table.orgId),
    crudPolicy({
      role: authenticatedRole,
      read: sql`(${table.orgId} IS NULL OR ${orgRls(table.orgId)})`,
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const ledRules = pgTable(
  "led_rules",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    name: text("name").notNull(),
    trigger: text("trigger").notNull(),
    event: text("event"),
    gameId: integer("game_id").references(() => games.id, { onDelete: "cascade" }),
    rules: jsonb("rules"),
    steps: jsonb("steps").notNull().default([]),
    soundClipId: integer("sound_clip_id").references(() => soundClips.id, {
      onDelete: "set null",
    }),
    position: integer("position").notNull().default(0),
    isEnabled: boolean("is_enabled").notNull().default(true),
    orgId: text("org_id").notNull(),
    isDeleted: boolean("is_deleted").notNull().default(false),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("led_rules_guid_idx").on(table.guid),
    index("led_rules_org_idx").on(table.orgId),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const csvExportTemplates = pgTable(
  "csv_export_templates",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").notNull().defaultRandom(),
    name: text("name").notNull(),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    marketplace: text("marketplace").$type<MarketplaceKey>(),
    columns: jsonb("columns").notNull().default([]),
    orgId: text("org_id").notNull(),
    isDeleted: boolean("is_deleted").notNull().default(false),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("csv_export_templates_guid_idx").on(table.guid),
    index("csv_export_templates_org_idx").on(table.orgId),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const orgEvents = pgTable(
  "org_events",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").notNull().defaultRandom(),
    kind: text("kind").$type<OrgEventKind>().notNull().default("other"),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    location: text("location").notNull().default(""),
    url: text("url"),
    startsOn: date("starts_on", { mode: "string" }).notNull(),
    endsOn: date("ends_on", { mode: "string" }),
    startTime: text("start_time"),
    endTime: text("end_time"),
    timeZone: text("time_zone").notNull(),
    repeats: text("repeats").$type<OrgEventRepeats>().notNull().default("none"),
    repeatsUntil: date("repeats_until", { mode: "string" }),
    details: jsonb("details").$type<OrgEventDetails>().notNull().default(EMPTY_ORG_EVENT_DETAILS),
    orgId: text("org_id").notNull(),
    isDeleted: boolean("is_deleted").notNull().default(false),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("org_events_guid_idx").on(table.guid),
    index("org_events_org_idx").on(table.orgId),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const soundRules = pgTable(
  "sound_rules",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    name: text("name").notNull(),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0),
    isEnabled: boolean("is_enabled").notNull().default(true),
    rules: jsonb("rules").notNull(),
    clipId: integer("clip_id").references(() => soundClips.id, {
      onDelete: "set null",
    }),
    orgId: text("org_id").notNull(),
    isDeleted: boolean("is_deleted").notNull().default(false),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("sound_rules_guid_idx").on(table.guid),
    index("sound_rules_org_game_idx").on(table.orgId, table.gameId),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const notificationRules = pgTable(
  "notification_rules",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    name: text("name").notNull(),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    isEnabled: boolean("is_enabled").notNull().default(true),
    rules: jsonb("rules").notNull(),
    integration: text("integration").notNull().default("discord"),
    channelId: text("channel_id"),
    roleId: text("role_id"),
    orgId: text("org_id").notNull(),
    isDeleted: boolean("is_deleted").notNull().default(false),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("notification_rules_guid_idx").on(table.guid),
    index("notification_rules_org_game_idx").on(table.orgId, table.gameId),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const orgSettings = pgTable(
  "org_settings",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    orgId: text("org_id").notNull(),
    primaryColor: text("primary_color"),
    shopPhotoKey: text("shop_photo_key"),
    shopPhotoDataUrl: text("shop_photo_data_url"),
    shopLogoLightKey: text("shop_logo_light_key"),
    shopLogoLightDataUrl: text("shop_logo_light_data_url"),
    shopLogoDarkKey: text("shop_logo_dark_key"),
    shopLogoDarkDataUrl: text("shop_logo_dark_data_url"),
    scannerLayout: text("scanner_layout"),
    discordNotifyOnScan: boolean("discord_notify_on_scan")
      .notNull()
      .default(false),
    discordScanUseThreads: boolean("discord_scan_use_threads")
      .notNull()
      .default(true),
    ocrEnabled: boolean("ocr_enabled").notNull().default(false),
    highAccuracyScans: boolean("high_accuracy_scans").notNull().default(false),
    foilStarDetectionEnabled: boolean("foil_star_detection_enabled")
      .notNull()
      .default(false),
    scanLedsEnabled: boolean("scan_leds_enabled").notNull().default(true),
    saveFullResolutionScanPhotos: boolean("save_full_resolution_scan_photos").notNull().default(false),
    watermarkScanImageDownloads: boolean("watermark_scan_image_downloads").notNull().default(true),
    foilLightingCheckEnabled: boolean("foil_lighting_check_enabled")
      .notNull()
      .default(false),
    sessionWrappedEnabled: boolean("session_wrapped_enabled")
      .notNull()
      .default(true),
    correctionBinPrompt: boolean("correction_bin_prompt")
      .notNull()
      .default(true),
    confirmCardCorrections: boolean("confirm_card_corrections")
      .notNull()
      .default(true),
    correctionAutoCloseSeconds: integer("correction_auto_close_seconds"),
    pauseScanningOnDeploy: boolean("pause_scanning_on_deploy")
      .notNull()
      .default(true),
    pauseOnUnidentifiedScans: boolean("pause_on_unidentified_scans")
      .notNull()
      .default(false),
    pauseOnAmbiguousScans: boolean("pause_on_ambiguous_scans")
      .notNull()
      .default(false),
    leaderboardOptIn: boolean("leaderboard_opt_in").notNull().default(false),
    unmatchedCardsInGrid: boolean("unmatched_cards_in_grid")
      .notNull()
      .default(false),
    priceSource: text("price_source").notNull().default("tcgplayer"),
    conditionMultipliers: jsonb("condition_multipliers"),
    conditionScale: text("condition_scale").notNull().default("tcgplayer"),
    buylistConfig: jsonb("buylist_config"),
    sellConfig: jsonb("sell_config"),
    businessPermissions: jsonb("business_permissions"),
    employeeTitles: jsonb("employee_titles"),
    lookingForCards: jsonb("looking_for_cards"),
    subdomain: text("subdomain"),
    domainShopCatalogId: integer("domain_shop_catalog_id"),
    discordGuildId: text("discord_guild_id"),
    discordLinkCode: text("discord_link_code"),
    discordLinkCodeExpiresAt: timestamp("discord_link_code_expires_at"),
    discordScanChannelId: text("discord_scan_channel_id"),
    discordScanThreadId: text("discord_scan_thread_id"),
    discordErrorChannelId: text("discord_error_channel_id"),
    discordErrorThreadId: text("discord_error_thread_id"),
    discordScanRoleId: text("discord_scan_role_id"),
    discordErrorRoleId: text("discord_error_role_id"),
    discordTradeChannelId: text("discord_trade_channel_id"),
    discordTradeRoleId: text("discord_trade_role_id"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("org_settings_org_idx").on(table.orgId),
    unique("org_settings_subdomain_idx").on(table.subdomain),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
    apiServiceOrgRead(table.orgId),
  ],
).enableRLS();

export const orgBilling = pgTable(
  "org_billing",
  {
    id: serial().primaryKey(),
    orgId: text("org_id").notNull(),
    stripeCustomerId: text("stripe_customer_id"),
    stripeSubscriptionId: text("stripe_subscription_id"),
    stripePriceId: text("stripe_price_id"),
    plan: text("plan").notNull().default("free"),
    status: text("status"),
    currentPeriodEnd: timestamp("current_period_end"),
    cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("org_billing_org_idx").on(table.orgId),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: false,
    }),
  ],
).enableRLS();

export const orgDailyScanUsage = pgTable(
  "org_daily_scan_usage",
  {
    orgId: text("org_id").notNull(),
    day: date("day", { mode: "string" }).notNull(),
    scanCount: integer("scan_count").notNull().default(0),
    unmatchedScanCount: integer("unmatched_scan_count").notNull().default(0),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.orgId, table.day] }),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: false,
    }),
  ],
).enableRLS();

export const auditLog = pgTable(
  "audit_log",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom().notNull(),
    orgId: text("org_id").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    action: text("action").notNull(),
    actorKind: text("actor_kind").notNull(),
    actorUserId: text("actor_user_id"),
    impersonatedByUserId: text("impersonated_by_user_id"),
    apiKeyGuid: text("api_key_guid"),
    before: jsonb("before"),
    after: jsonb("after"),
    summary: text("summary"),
    details: jsonb("details"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    unique("audit_log_guid_idx").on(table.guid),
    index("audit_log_entity_idx").on(
      table.orgId,
      table.entityType,
      table.entityId,
      table.createdAt.desc(),
    ),
    index("audit_log_org_action_idx").on(
      table.orgId,
      table.action,
      table.createdAt.desc(),
    ),
    index("audit_log_org_created_idx").on(table.orgId, table.createdAt.desc()),
    apiServiceOrgInsert(table.orgId),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const impersonationAudit = pgTable(
  "impersonation_audit",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom(),
    adminUserId: text("admin_user_id").notNull(),
    adminEmail: text("admin_email"),
    targetUserId: text("target_user_id").notNull(),
    targetEmail: text("target_email"),
    startedAt: timestamp("started_at").defaultNow().notNull(),
    endedAt: timestamp("ended_at"),
    allowsEdits: boolean("allows_edits"),
  },
  (table) => [
    unique("impersonation_audit_guid_idx").on(table.guid),
    crudPolicy({
      role: authenticatedRole,
      read: false,
      modify: false,
    }),
  ],
).enableRLS();

export const sandboxOrganizations = pgTable(
  "sandbox_organizations",
  {
    orgId: text("org_id").primaryKey(),
    sourceOrgId: text("source_org_id").notNull(),
    createdByUserId: text("created_by_user_id").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  () => [
    crudPolicy({
      role: authenticatedRole,
      read: false,
      modify: false,
    }),
  ],
).enableRLS();

export const platformSyncApiKeys = pgTable(
  "platform_sync_api_keys",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom().notNull(),
    name: text("name").notNull(),
    keyPrefix: text("key_prefix").notNull(),
    keyHash: text("key_hash").notNull(),
    permissions: text("permissions").array().notNull(),
    createdBy: text("created_by").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    lastUsedAt: timestamp("last_used_at"),
    revokedAt: timestamp("revoked_at"),
  },
  (table) => [
    unique("platform_sync_api_keys_guid_idx").on(table.guid),
    unique("platform_sync_api_keys_hash_idx").on(table.keyHash),
    crudPolicy({
      role: authenticatedRole,
      read: false,
      modify: false,
    }),
  ],
).enableRLS();

export const platformFoilLabels = pgTable(
  "platform_foil_labels",
  {
    id: serial().primaryKey(),
    scanId: uuid("scan_id").notNull(),
    orgId: text("org_id").notNull(),
    gameKey: text("game_key"),
    cardId: text("card_id").notNull(),
    cardLang: text("card_lang"),
    capturedImageKey: text("captured_image_key"),
    isFoil: boolean("is_foil").notNull(),
    savedIsFoil: boolean("saved_is_foil").notNull(),
    savedFoilType: text("saved_foil_type"),
    foilScore: doublePrecision("foil_score"),
    labelledByUserId: text("labelled_by_user_id").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("platform_foil_labels_scan_id_idx").on(table.scanId),
    crudPolicy({
      role: authenticatedRole,
      read: false,
      modify: false,
    }),
  ],
).enableRLS();

export const platformMatchValidations = pgTable(
  "platform_match_validations",
  {
    id: serial().primaryKey(),
    scanId: uuid("scan_id").notNull(),
    orgId: text("org_id").notNull(),
    gameKey: text("game_key"),
    cardId: text("card_id").notNull(),
    cardLang: text("card_lang"),
    capturedImageKey: text("captured_image_key"),
    isCorrectMatch: boolean("is_correct_match"),
    isBadScan: boolean("is_bad_scan").notNull().default(false),
    matchedBy: text("matched_by"),
    lowConfidenceMatch: boolean("low_confidence_match").notNull(),
    validatedByUserId: text("validated_by_user_id").notNull(),
    validatorOrgId: text("validator_org_id"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    unique("platform_match_validations_scan_user_idx").on(
      table.scanId,
      table.validatedByUserId,
    ),
    index("platform_match_validations_scan_idx").on(table.scanId),
    index("platform_match_validations_user_idx").on(table.validatedByUserId),
    crudPolicy({
      role: authenticatedRole,
      read: false,
      modify: false,
    }),
  ],
).enableRLS();

export const platformUserRoles = pgTable("platform_user_roles", {
  userId: text("user_id").primaryKey(),
  role: text("role").notNull().default("user"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const apiKeyUsageDaily = pgTable(
  "api_key_usage_daily",
  {
    apiKeyId: integer("api_key_id")
      .notNull()
      .references(() => orgApiKeys.id),
    orgId: text("org_id").notNull(),
    endpoint: text("endpoint").notNull(),
    day: date("day", { mode: "string" }).notNull(),
    requestCount: integer("request_count").notNull().default(0),
    rateLimitedCount: integer("rate_limited_count").notNull().default(0),
    lastRequestAt: timestamp("last_request_at").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.apiKeyId, table.endpoint, table.day] }),
    index("api_key_usage_daily_day_idx").on(table.day),
  ],
);

export const publicRouteUsageDaily = pgTable(
  "public_route_usage_daily",
  {
    endpoint: text("endpoint").notNull(),
    day: date("day", { mode: "string" }).notNull(),
    requestCount: integer("request_count").notNull().default(0),
    rateLimitedCount: integer("rate_limited_count").notNull().default(0),
    lastRequestAt: timestamp("last_request_at").notNull(),
  },
  (table) => [primaryKey({ columns: [table.endpoint, table.day] })],
);

export const scanStats = pgTable(
  "scan_stats",
  {
    scanId: uuid("scan_id").primaryKey(),
    orgId: text("org_id"),
    outcome: text("outcome").notNull(),
    matchPercent: doublePrecision("match_percent"),
    hasAlternatives: boolean("has_alternatives").notNull().default(false),
    isCorrected: boolean("is_corrected").notNull().default(false),
    vectorizedOn: text("vectorized_on"),
    scannedByUserId: text("scanned_by_user_id"),
    deviceGuid: text("device_guid"),
    scannedAt: timestamp("scanned_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("scan_stats_org_scanned_idx").on(table.orgId, table.scannedAt),
    index("scan_stats_org_device_scanned_idx")
      .on(table.orgId, table.deviceGuid, table.scannedAt)
      .where(sql`${table.deviceGuid} IS NOT NULL`),
    index("scan_stats_created_idx").on(table.createdAt),
    index("scan_stats_org_user_scanned_idx").on(
      table.orgId,
      table.scannedByUserId,
      table.scannedAt,
    ),
  ],
);

export const leaderboardSnapshots = pgTable("leaderboard_snapshots", {
  variant: text("variant").primaryKey(),
  day: text("day").notNull(),
  payload: jsonb("payload").notNull(),
  computedAt: timestamp("computed_at", { withTimezone: true }).notNull(),
  computeDurationMs: integer("compute_duration_ms").notNull(),
}).enableRLS();

export const statsSyncKeys = pgTable(
  "stats_sync_keys",
  {
    id: serial().primaryKey(),
    orgId: text("org_id").notNull(),
    keyPrefix: text("key_prefix").notNull(),
    keyHash: text("key_hash").notNull(),
    createdBy: text("created_by").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    lastSyncedAt: timestamp("last_synced_at"),
    revokedAt: timestamp("revoked_at"),
  },
  (table) => [
    unique("stats_sync_keys_hash_idx").on(table.keyHash),
    uniqueIndex("stats_sync_keys_live_org_idx")
      .on(table.orgId)
      .where(sql`${table.revokedAt} IS NULL`),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
  ],
).enableRLS();

export const selfHostedDailyScanStats = pgTable(
  "self_hosted_daily_scan_stats",
  {
    orgId: text("org_id").notNull(),
    day: date("day", { mode: "string" }).notNull(),
    scanCount: integer("scan_count").notNull(),
    matchedCount: integer("matched_count").notNull(),
    unmatchedCount: integer("unmatched_count").notNull(),
    correctedCount: integer("corrected_count").notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.orgId, table.day] }),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: false,
    }),
  ],
).enableRLS();

export const statsSyncConnections = pgTable(
  "stats_sync_connections",
  {
    orgId: text("org_id").primaryKey(),
    syncKey: text("sync_key").notNull(),
    keyPrefix: text("key_prefix").notNull(),
    connectedBy: text("connected_by").notNull(),
    connectedAt: timestamp("connected_at").defaultNow().notNull(),
    lastSyncedAt: timestamp("last_synced_at"),
    lastAttemptAt: timestamp("last_attempt_at"),
    lastErrorCode: text("last_error_code"),
    syncedScanCount: integer("synced_scan_count"),
  },
  () => [
    crudPolicy({
      role: authenticatedRole,
      read: false,
      modify: false,
    }),
  ],
).enableRLS();

export const priceSyncFollowUps = pgTable("price_sync_follow_ups", {
  orgId: text("org_id").primaryKey(),
  pricesSyncedAt: timestamp("prices_synced_at").notNull(),
  attempts: integer("attempts").default(0).notNull(),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  serverUrl: text("server_url").default("").notNull(),
  failedAt: timestamp("failed_at"),
  repricedAt: timestamp("repriced_at"),
  repricedCardCount: integer("repriced_card_count").default(0).notNull(),
  repricedValueChange: doublePrecision("repriced_value_change").default(0).notNull(),
  queuedAt: timestamp("queued_at").defaultNow().notNull(),
}).enableRLS();

export const manapoolConnections = pgTable(
  "manapool_connections",
  {
    orgId: text("org_id").primaryKey(),
    username: text("username").notNull(),
    accessToken: text("access_token").notNull(),
    accessTokenExpiresAt: timestamp("access_token_expires_at").notNull(),
    refreshToken: text("refresh_token").notNull(),
    tokensRefreshedAt: timestamp("tokens_refreshed_at").defaultNow().notNull(),
    connectedBy: text("connected_by").notNull(),
    connectedAt: timestamp("connected_at").defaultNow().notNull(),
    lastUploadedAt: timestamp("last_uploaded_at"),
    lastErrorCode: text("last_error_code"),
    uploadedCopyCount: integer("uploaded_copy_count").default(0).notNull(),
    scopes: text("scopes").default("").notNull(),
    orderWebhookKey: text("order_webhook_key"),
    orderWebhookId: text("order_webhook_id"),
    orderWebhookSecret: text("order_webhook_secret"),
    lastOrderImportedAt: timestamp("last_order_imported_at"),
    importedOrderCount: integer("imported_order_count").default(0).notNull(),
  },
  (table) => [
    unique("manapool_connections_order_webhook_key_idx").on(table.orderWebhookKey),
    crudPolicy({
      role: authenticatedRole,
      read: false,
      modify: false,
    }),
  ],
).enableRLS();

export const orgMarketplaces = pgTable(
  "org_marketplaces",
  {
    id: serial().primaryKey(),
    orgId: text("org_id").notNull(),
    marketplace: text("marketplace").notNull(),
    stockSyncEnabledAt: timestamp("stock_sync_enabled_at"),
    activities: jsonb("activities").$type<MarketplaceActivities>().notNull().default({}),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("org_marketplaces_org_marketplace_idx").on(table.orgId, table.marketplace),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
    apiServiceOrgRead(table.orgId),
    ...apiServiceOrgWrite(table.orgId),
    apiServiceOrgInsert(table.orgId),
  ],
).enableRLS();

export const marketplaceStockRemovals = pgTable(
  "marketplace_stock_removals",
  {
    id: serial().primaryKey(),
    guid: uuid("guid").defaultRandom().notNull(),
    orgId: text("org_id").notNull(),
    marketplace: text("marketplace").notNull(),
    collectionCardGuid: uuid("collection_card_guid"),
    gameKey: text("game_key").notNull(),
    collectionLang: text("collection_lang").notNull(),
    card: jsonb("card").notNull(),
    condition: text("condition").notNull(),
    isFoil: boolean("is_foil").notNull(),
    foilType: text("foil_type"),
    stamp: text("stamp"),
    language: text("language"),
    reason: text("reason").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    unique("marketplace_stock_removals_guid_idx").on(table.guid),
    index("marketplace_stock_removals_org_marketplace_idx").on(table.orgId, table.marketplace, table.createdAt),
    crudPolicy({
      role: authenticatedRole,
      read: orgRls(table.orgId),
      modify: orgRls(table.orgId),
    }),
    apiServiceOrgRead(table.orgId),
    ...apiServiceOrgWrite(table.orgId),
  ],
).enableRLS();

export const platformBillingSettings = pgTable("platform_billing_settings", {
  id: text("id").primaryKey(),
  isLegacyPricingActive: boolean("is_legacy_pricing_active")
    .notNull()
    .default(true),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const platformShareLinkSettings = pgTable("platform_share_link_settings", {
  id: text("id").primaryKey(),
  tradeLinkHours: integer("trade_link_hours").notNull(),
  restrictedShareLinkHours: integer("restricted_share_link_hours").notNull(),
  tradeLinkHourOptions: integer("trade_link_hour_options").array(),
  restrictedShareLinkHourOptions: integer("restricted_share_link_hour_options").array(),
  monitorLinkExpiryDays: integer("monitor_link_expiry_days").array().notNull(),
  shareShortDomain: text("share_short_domain"),
  catalogShortDomain: text("catalog_short_domain"),
  tradeShortDomain: text("trade_short_domain"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const platformAppSettings = pgTable("platform_app_settings", {
  id: text("id").primaryKey(),
  storageLocationsPerOrg: integer("storage_locations_per_org").notNull(),
  disabledDataSections: text("disabled_data_sections").array().notNull().default(sql`'{}'::text[]`),
  embeddingWorkLocation: text("embedding_work_location").notNull().default("server"),
  ocrWorkLocation: text("ocr_work_location").notNull().default("server"),
  showsMatchConfidence: boolean("shows_match_confidence").notNull().default(true),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const platformFeatureFlags = pgTable("platform_feature_flags", {
  key: text("key").primaryKey(),
  rollout: text("rollout").notNull(),
  organizationIds: text("organization_ids").array().notNull(),
  rolloutChangedAt: timestamp("rollout_changed_at"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const platformStatsSettings = pgTable("platform_stats_settings", {
  id: text("id").primaryKey(),
  stats: jsonb("stats").notNull().default([]),
  lastPostedAt: timestamp("last_posted_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const platformDiscordChannels = pgTable("platform_discord_channels", {
  key: text("key").primaryKey(),
  guildId: text("guild_id"),
  channelId: text("channel_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const platformDiscordRoles = pgTable("platform_discord_roles", {
  key: text("key").primaryKey(),
  guildId: text("guild_id"),
  roleId: text("role_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const discordUserLinks = pgTable(
  "discord_user_links",
  {
    userId: text("user_id").primaryKey(),
    discordUserId: text("discord_user_id"),
    discordUsername: text("discord_username"),
    linkCode: text("link_code"),
    linkCodeExpiresAt: timestamp("link_code_expires_at"),
    linkedAt: timestamp("linked_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("discord_user_links_discord_user_idx").on(table.discordUserId),
    uniqueIndex("discord_user_links_code_idx").on(table.linkCode),
  ],
).enableRLS();

export const customerStatusMessages = pgTable("customer_status_messages", {
  userId: text("user_id").primaryKey(),
  tradeOffersEnabledAt: timestamp("trade_offers_enabled_at"),
  cardReservationsEnabledAt: timestamp("card_reservations_enabled_at"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}).enableRLS();

export const tcgplayerPrices = pgTable(
  "tcgplayer_prices",
  {
    productId: integer("product_id").notNull(),
    subType: text("sub_type").notNull(),
    categoryId: integer("category_id").notNull(),
    lowPrice: doublePrecision("low_price"),
    marketPrice: doublePrecision("market_price"),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.productId, table.subType] })],
);

export const tcgplayerProducts = pgTable(
  "tcgplayer_products",
  {
    productId: integer("product_id").primaryKey(),
    categoryId: integer("category_id").notNull(),
    groupId: integer("group_id").notNull(),
    groupName: text("group_name"),
    name: text("name").notNull(),
    number: text("number"),
    rarity: text("rarity"),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("tcgplayer_products_category_number_idx").on(
      table.categoryId,
      table.number,
    ),
  ],
);

export const tcgplayerSkus = pgTable(
  "tcgplayer_skus",
  {
    productId: integer("product_id").notNull(),
    variant: text("variant").notNull(),
    language: text("language").notNull(),
    categoryId: integer("category_id").notNull(),
    setId: integer("set_id").notNull(),
    nearMintSkuId: integer("near_mint_sku_id"),
    lightlyPlayedSkuId: integer("lightly_played_sku_id"),
    moderatelyPlayedSkuId: integer("moderately_played_sku_id"),
    heavilyPlayedSkuId: integer("heavily_played_sku_id"),
    damagedSkuId: integer("damaged_sku_id"),
    nearMintMarketPrice: doublePrecision("near_mint_market_price"),
    lightlyPlayedMarketPrice: doublePrecision("lightly_played_market_price"),
    moderatelyPlayedMarketPrice: doublePrecision("moderately_played_market_price"),
    heavilyPlayedMarketPrice: doublePrecision("heavily_played_market_price"),
    damagedMarketPrice: doublePrecision("damaged_market_price"),
    nearMintListingCount: integer("near_mint_listing_count"),
    lightlyPlayedListingCount: integer("lightly_played_listing_count"),
    moderatelyPlayedListingCount: integer("moderately_played_listing_count"),
    heavilyPlayedListingCount: integer("heavily_played_listing_count"),
    damagedListingCount: integer("damaged_listing_count"),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.productId, table.variant, table.language] }),
    index("tcgplayer_skus_category_set_idx").on(table.categoryId, table.setId),
  ],
);

export const tcgplayerSkuSets = pgTable(
  "tcgplayer_sku_sets",
  {
    categoryId: integer("category_id").notNull(),
    setId: integer("set_id").notNull(),
    productsModified: text("products_modified"),
    skusModified: text("skus_modified"),
    skuCount: integer("sku_count"),
    syncedAt: timestamp("synced_at").defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.categoryId, table.setId] })],
);

export const tcgplayerPriceSets = pgTable(
  "tcgplayer_price_sets",
  {
    categoryId: integer("category_id").notNull(),
    setId: integer("set_id").notNull(),
    productsModified: text("products_modified"),
    pricingModified: text("pricing_modified"),
    syncedAt: timestamp("synced_at").defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.categoryId, table.setId] })],
);

export const cardmarketPrices = pgTable(
  "cardmarket_prices",
  {
    productId: integer("product_id").primaryKey(),
    gameId: integer("game_id").notNull(),
    low: doublePrecision("low"),
    trend: doublePrecision("trend"),
    avg: doublePrecision("avg"),
    avg1: doublePrecision("avg1"),
    avg7: doublePrecision("avg7"),
    avg30: doublePrecision("avg30"),
    lowFoil: doublePrecision("low_foil"),
    trendFoil: doublePrecision("trend_foil"),
    avgFoil: doublePrecision("avg_foil"),
    avg1Foil: doublePrecision("avg1_foil"),
    avg7Foil: doublePrecision("avg7_foil"),
    avg30Foil: doublePrecision("avg30_foil"),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("cardmarket_prices_game_idx").on(table.gameId)],
);

export const cardmarketProducts = pgTable(
  "cardmarket_products",
  {
    productId: integer("product_id").primaryKey(),
    gameId: integer("game_id").notNull(),
    name: text("name").notNull(),
    matchName: text("match_name").notNull(),
    expansionId: integer("expansion_id"),
    metacardId: integer("metacard_id"),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("cardmarket_products_game_match_name_idx").on(
      table.gameId,
      table.matchName,
    ),
  ],
);

export const cardKingdomPrices = pgTable(
  "cardkingdom_prices",
  {
    productId: integer("product_id").primaryKey(),
    scryfallId: text("scryfall_id"),
    isFoil: boolean("is_foil").notNull(),
    setCode: text("set_code").notNull(),
    number: text("number").notNull(),
    retail: doublePrecision("retail"),
    retailQty: integer("retail_qty"),
    buylist: doublePrecision("buylist"),
    buylistQty: integer("buylist_qty"),
    url: text("url"),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("cardkingdom_prices_scryfall_idx").on(table.scryfallId),
    index("cardkingdom_prices_set_number_idx").on(table.setCode, table.number),
  ],
);

export const manapoolPrices = pgTable(
  "manapool_prices",
  {
    manapoolCardId: text("manapool_card_id").primaryKey(),
    scryfallId: text("scryfall_id"),
    tcgplayerProductId: integer("tcgplayer_product_id"),
    market: doublePrecision("market"),
    marketFoil: doublePrecision("market_foil"),
    url: text("url"),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("manapool_prices_scryfall_idx").on(table.scryfallId),
    index("manapool_prices_tcgplayer_product_idx").on(table.tcgplayerProductId),
  ],
);

export const cardPrices = pgTable(
  "card_prices",
  {
    gameKey: text("game_key").notNull(),
    lang: text("lang").notNull(),
    cardId: text("card_id").notNull(),
    price: doublePrecision("price"),
    priceFoil: doublePrecision("price_foil"),
    priceEur: doublePrecision("price_eur"),
    priceEurFoil: doublePrecision("price_eur_foil"),
    priceCardKingdom: doublePrecision("price_card_kingdom"),
    priceCardKingdomFoil: doublePrecision("price_card_kingdom_foil"),
    priceManapool: doublePrecision("price_manapool"),
    priceManapoolFoil: doublePrecision("price_manapool_foil"),
    details: jsonb("details").$type<CardPriceDetails>(),
    rulesVersion: integer("rules_version"),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.gameKey, table.lang, table.cardId] }),
    crudPolicy({
      role: authenticatedRole,
      read: true,
      modify: false,
    }),
    apiServiceRead(sql`true`),
  ],
).enableRLS();

export const cardPriceHistory = pgTable(
  "card_price_history",
  {
    gameKey: text("game_key").notNull(),
    lang: text("lang").notNull(),
    cardId: text("card_id").notNull(),
    day: date("day", { mode: "string" }).notNull(),
    priceCents: integer("price_cents"),
    priceFoilCents: integer("price_foil_cents"),
    priceEurCents: integer("price_eur_cents"),
    priceEurFoilCents: integer("price_eur_foil_cents"),
    priceCardKingdomCents: integer("price_card_kingdom_cents"),
    priceCardKingdomFoilCents: integer("price_card_kingdom_foil_cents"),
    priceManapoolCents: integer("price_manapool_cents"),
    priceManapoolFoilCents: integer("price_manapool_foil_cents"),
    startsNewPriceBasis: boolean("starts_new_price_basis").default(false).notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.gameKey, table.lang, table.cardId, table.day],
    }),
    crudPolicy({
      role: authenticatedRole,
      read: true,
      modify: false,
    }),
  ],
).enableRLS();

export const binSetRelations = relations(binSets, ({ many, one }) => ({
  bins: many(bins),
  game: one(games, {
    fields: [binSets.gameId],
    references: [games.id],
  }),
}));

export const binRelations = relations(bins, ({ one }) => ({
  binSet: one(binSets, {
    fields: [bins.binSet],
    references: [binSets.id],
  }),
  claimedStorageLocation: one(storageLocations, {
    fields: [bins.claimedStorageLocationId],
    references: [storageLocations.id],
  }),
  emptyIntoCollection: one(collections, {
    fields: [bins.emptyIntoCollectionId],
    references: [collections.id],
  }),
}));

export const collectionRelations = relations(collections, ({ many }) => ({
  cards: many(collectionCards),
}));

export const collectionCardsRelations = relations(
  collectionCards,
  ({ one }) => ({
    collection: one(collections, {
      fields: [collectionCards.collectionId],
      references: [collections.id],
    }),
  }),
);

export const unmatchedCardsRelations = relations(unmatchedCards, ({ one }) => ({
  collection: one(collections, {
    fields: [unmatchedCards.collectionId],
    references: [collections.id],
  }),
}));
