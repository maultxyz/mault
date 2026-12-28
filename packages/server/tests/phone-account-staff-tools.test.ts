import assert from "node:assert/strict";
import { test } from "node:test";
import {
  activeScanSessionsByOrg,
  appSettingsFormSchema,
  appSettingsFromFormValues,
  appSettingsToFormValues,
  buildFieldDefinition,
  buildGamesExport,
  csvExportColumnHeader,
  csvExportColumnOptions,
  csvExportColumnsForNewGame,
  csvExportTemplateFormSchema,
  csvExportTemplateFromFormValues,
  csvExportTemplateToFormValues,
  DEFAULT_APP_LIMITS,
  DEFAULT_DATA_SECTIONS,
  DEFAULT_SHARE_LINK_LENGTHS,
  DEFAULT_VISION_WORK_LOCATIONS,
  gamesMatchingSearch,
  parseGamesExport,
  planGamesImport,
  serializeGamesExport,
  verifyEmailFormSchema,
  type ActiveScanSession,
  type CsvExportTemplate,
  type Game,
} from "@magic-vault/shared";

const fieldDefinitions = [
  buildFieldDefinition({ field: "artist", label: "Artist", type: "string", path: "artist" }),
];
const GAME_GUID = "0b8c7f0e-4a3e-4d6b-9a51-6f2d1c3e8a90";
const mtg = {
  guid: GAME_GUID,
  key: "mtg",
  name: "Magic: The Gathering",
  apiDocsUrl: null,
  cardThickness: null,
  isActive: true,
  fieldDefinitions,
} as unknown as Game;
const settings = {
  shareLinkLengths: DEFAULT_SHARE_LINK_LENGTHS,
  shortLinkDomains: { share: "https://go.example.com", catalog: null, trade: null },
  limits: DEFAULT_APP_LIMITS,
  dataSections: DEFAULT_DATA_SECTIONS,
  visionWork: DEFAULT_VISION_WORK_LOCATIONS,
  showsMatchConfidence: false,
};

test("a new export template starts valid once it is named and sends empty headers as null", () => {
  const values = { ...csvExportTemplateToFormValues(null, [mtg]), name: "My store" };
  assert.equal(values.gameGuid, GAME_GUID);
  assert.equal(csvExportTemplateFormSchema.safeParse(values).success, true);
  const input = csvExportTemplateFromFormValues(values, false);
  assert.ok(input.columns.every((column) => column.header === null));
  assert.equal("marketplace" in input, false);
  assert.equal(csvExportTemplateFromFormValues(values, true).marketplace, null);
});

test("an existing export template keeps its headers and drops game fields when the game changes", () => {
  const values = csvExportTemplateToFormValues(
    {
      guid: "t",
      name: "Shop",
      gameGuid: GAME_GUID,
      columns: [
        { source: "copy", key: "name", header: "Title" },
        { source: "field", key: "artist", header: null },
      ],
    } as unknown as CsvExportTemplate,
    [],
  );
  assert.deepEqual(values.columns.map((column) => column.header), ["Title", ""]);
  assert.deepEqual(csvExportColumnsForNewGame(values.columns).map((column) => column.key), ["name"]);
  assert.equal(csvExportColumnHeader({ source: "field", key: "artist", header: null }, mtg), "Artist");
  assert.ok(csvExportColumnOptions(mtg, (key) => key).some((option) => option.source === "field" && option.key === "artist"));
});

test("a games file round-trips and is split into new and existing games", () => {
  const parsed = parseGamesExport(serializeGamesExport(buildGamesExport([mtg, { ...mtg, guid: "x", key: "gundam", name: "Gundam" }])));
  const plan = planGamesImport(parsed, [mtg]);
  assert.deepEqual(plan.creates.map((game) => game.key), ["gundam"]);
  assert.deepEqual(plan.updates.map(({ guid }) => guid), [GAME_GUID]);
  assert.throws(() => parseGamesExport('{"formatVersion":2,"games":[]}'));
  assert.deepEqual(gamesMatchingSearch([mtg], " MAGIC "), [mtg]);
  assert.deepEqual(gamesMatchingSearch([mtg], "pokemon"), []);
});

test("app settings survive the form and reject bad lengths and limits", () => {
  const values = appSettingsToFormValues(settings);
  assert.equal(appSettingsFormSchema.safeParse(values).success, true);
  assert.deepEqual(appSettingsFromFormValues(values), settings);
  assert.equal(appSettingsFormSchema.safeParse({ ...values, tradeLinkHoursText: "1, soon" }).success, false);
  assert.equal(appSettingsFormSchema.safeParse({ ...values, storageLocationsPerOrg: Number.NaN }).success, false);
});

test("scan sessions are grouped by organization in the order they arrive", () => {
  const session = (orgId: string, collectionGuid: string) => ({ orgId, collectionGuid }) as ActiveScanSession;
  const groups = activeScanSessionsByOrg([session("a", "1"), session("b", "2"), session("a", "3")]);
  assert.deepEqual(groups.map((group) => group.map((entry) => entry.collectionGuid)), [["1", "3"], ["2"]]);
});

test("an email verification code is exactly six digits", () => {
  assert.equal(verifyEmailFormSchema.safeParse({ otp: " 123456 " }).success, true);
  assert.equal(verifyEmailFormSchema.safeParse({ otp: "12345" }).success, false);
  assert.equal(verifyEmailFormSchema.safeParse({ otp: "12a456" }).success, false);
});
