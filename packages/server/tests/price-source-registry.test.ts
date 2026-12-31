import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import {
  CARD_PRICE_KEYS,
  FEATURE_FLAG_KEYS,
  MARKETPLACES,
  PRICE_SOURCE_DEFINITIONS,
  priceSourceForApp,
  PRICE_SOURCES,
  PRICE_SOURCES_KNOWN_TO_APPS_WITHOUT_SOURCE_LIST,
  PRICING_INPUTS,
  type PriceSource,
} from "@magic-vault/shared";
import { getTableColumns } from "drizzle-orm";
import { cardPriceColumnName } from "../src/db/price-columns";
import { cardPriceHistory, cardPrices } from "../src/db/schema";
import { PRICE_SOURCE_PRICE_APPLIERS } from "../src/lib/constants/price-source-providers";

const REPO_ROOT = new URL("../../../", import.meta.url);
const readJson = (path: string) => JSON.parse(readFileSync(new URL(path, REPO_ROOT), "utf8"));
const LOCALES = ["en", "de", "fr"] as const;

test("every price source has its fields, rule field, rule inputs and flag", () => {
  const ruleFields = PRICE_SOURCES.map((source) => PRICE_SOURCE_DEFINITIONS[source].ruleField);
  assert.equal(new Set(ruleFields).size, ruleFields.length);
  assert.equal(new Set(PRICING_INPUTS).size, PRICING_INPUTS.length);
  for (const source of PRICE_SOURCES) {
    const definition = PRICE_SOURCE_DEFINITIONS[source];
    assert.ok(definition.name.trim(), source);
    assert.ok(Object.keys(definition.pricingInputs).length > 0, `${source} has no pricing rule input`);
    assert.ok(CARD_PRICE_KEYS.includes(definition.fields.price), source);
    assert.ok(CARD_PRICE_KEYS.includes(definition.fields.priceFoil), source);
    if (definition.releaseFlag) assert.ok(FEATURE_FLAG_KEYS.includes(definition.releaseFlag), source);
  }
});

test("apps without a source are shown one they know in the same currency", () => {
  for (const source of PRICE_SOURCES) {
    const known = PRICE_SOURCES_KNOWN_TO_APPS_WITHOUT_SOURCE_LIST as readonly PriceSource[];
    if (known.includes(source)) continue;
    const { fallbackForOlderApps, currency } = PRICE_SOURCE_DEFINITIONS[source];
    assert.ok(fallbackForOlderApps, `${source} needs fallbackForOlderApps`);
    const shown = priceSourceForApp(source, known);
    assert.ok(known.includes(shown), source);
    assert.equal(PRICE_SOURCE_DEFINITIONS[shown].currency, currency, source);
  }
});

test("every price source is stored, synced and kept in history", () => {
  const priceColumns = Object.values(getTableColumns(cardPrices)).map((column) => column.name);
  const historyColumns = Object.values(getTableColumns(cardPriceHistory)).map((column) => column.name);
  const snapshots = readdirSync(new URL("drizzle/meta/", REPO_ROOT)).filter((file) => file.endsWith("_snapshot.json")).sort();
  const latest = readJson(`drizzle/meta/${snapshots.at(-1)}`);
  const migratedColumns = (table: string) => Object.keys(latest.tables[`public.${table}`].columns);
  for (const key of CARD_PRICE_KEYS) {
    const column = cardPriceColumnName(key);
    assert.ok(priceColumns.includes(column), column);
    assert.ok(historyColumns.includes(`${column}_cents`), `${column}_cents`);
    assert.ok(migratedColumns("card_prices").includes(column), `run db:generate for card_prices.${column}`);
    assert.ok(migratedColumns("card_price_history").includes(`${column}_cents`), `run db:generate for ${column}_cents`);
  }
  for (const source of PRICE_SOURCES) assert.equal(typeof PRICE_SOURCE_PRICE_APPLIERS[source], "function", source);
});

test("every pricing rule input is labelled in every locale of both apps", () => {
  for (const locale of LOCALES) {
    const web = readJson(`packages/web/src/locales/${locale}/business.json`).pricingRules;
    const expo = readJson(`packages/mobile/src/locales/${locale}.json`).business.pricingRules;
    for (const input of PRICING_INPUTS) {
      assert.ok(web.inputs[input], `web ${locale} pricingRules.inputs.${input}`);
      assert.ok(web.inputHelp[input], `web ${locale} pricingRules.inputHelp.${input}`);
      assert.ok(expo.inputs[input], `Expo ${locale} business.pricingRules.inputs.${input}`);
      assert.ok(expo.inputHelp[input], `Expo ${locale} business.pricingRules.inputHelp.${input}`);
    }
  }
});

test("every marketplace lists in its price source's currency", () => {
  for (const marketplace of MARKETPLACES) {
    assert.ok(PRICE_SOURCES.includes(marketplace.priceSource), marketplace.key);
    assert.equal(marketplace.listingCurrency, PRICE_SOURCE_DEFINITIONS[marketplace.priceSource].currency);
  }
});
