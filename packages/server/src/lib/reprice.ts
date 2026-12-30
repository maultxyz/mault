import { setTimeout } from "node:timers/promises";
import {
  cardSellPrice,
  conditionFactor,
  cardPriceFor,
  mainPriceAppliesToFinish,
  PRICE_SOURCE_DEFINITIONS,
  PRICE_SOURCES,
  PRICING_INPUTS,
  type PlayingCardCardmarketPrice,
  evaluatePricingRules,
  reachesPriceChangeLimit,
  PRICE_SOURCE_FIELDS,
  sellPricingRules,
  REPRICE_PREVIEW_MAX_ROWS,
  toCardCondition,
  type CardCondition,
  type OrgPricing,
  type PriceWarningSettings,
  type PricingRule,
  type PricingInputValues,
  type AutoRepriceRun,
  type CardSellRule,
  type PricingRuleResult,
  type RepriceCardInputs,
  type RepriceChange,
  type RepriceScope,
  type RepriceSummary,
  type SellPriceConfig,
} from "@magic-vault/shared";
import { sql, type SQL } from "drizzle-orm";
import { backgroundWorkDb, type db, type Transaction } from "../db";
import { collectionCards, orgSettings } from "../db/schema";
import { logActivity } from "./activity-log";
import { automaticAuditRecorder } from "./audit/audit-log";
import {
  cardPriceChangeFromRow,
  isSellPriceChange,
  pricingRuleNames,
  recordCardPriceChanges,
} from "./card-price-changes";
import { loadSellPriceConfig, toSellRule } from "./card-pricing";
import {
  cardPriceColumnsJsonSql,
  cardPricesJoinSql,
  cardSourcePriceDaysAgoSql,
  isInPricedLanguageSql,
  hasNewPriceRulesSql,
  joinedScannedCardPriceSql,
  mainPriceAppliesSql,
} from "./card-price-sql";
import { foilOnlyCardmarketPrice } from "./card-search/cardmarket-prices";
import { allLanguagesPricesOf } from "./card-search/all-languages-prices";
import { ADAPTERS_BY_GAME_KEY } from "./card-search/resolve";
import { ALL_LANGUAGES_PRICE_KEYS, CARD_PRICE_COLUMNS, CC_ALIAS_SQL_COLUMNS } from "./constants/card-prices";
import type { CardPriceKey } from "./interfaces/card-prices";
import {
  PRICING_INPUTS_READ_FROM_SOURCE_RECORDS,
  REPRICE_CHANGES_TRIM_FACTOR,
  REPRICE_PAGE_SIZE,
  REPRICE_UPDATE_CHUNK_SIZE,
} from "./constants/reprice";
import type {
  CardPriceChangeInsert,
  EffectiveSellPrice,
} from "./interfaces/card-price-changes";
import type {
  AutoRepriceProgress,
  HeldPrice,
  QueuedRepriceCards,
  RepriceCardScope,
  RepriceCardRow,
  RepriceMarginConversion,
  RepriceOptions,
  RepricePageRunner,
  RepriceRuleUpdate,
  TcgplayerCopyPrices,
} from "./interfaces/reprice";
import type { AuditRecorder } from "./interfaces/audit";
import { isFeatureEnabled } from "./feature-flags";
import { replaceHeldPrices } from "./held-prices";
import { PRICE_SYNC_FOLLOW_UP_PAGE_PAUSE_MS } from "./constants/price-sync-follow-up";
import { businessCardSql, inventoryCardSql } from "./inventory-sql";
import { orgHasFeature } from "./plan-config";
import { acceptRepricedSellPrices } from "./price-warnings";
import { loadOrgPricing } from "./price-source";
import { notifyAutoRepriced } from "./push-notifications/notify";
import { integerArraySql, uuidArraySql } from "./sql-arrays";

type Runner = Transaction | typeof db;

function toNumberOrNull(value: unknown): number | null {
  if (value == null) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function scaled(value: number | null | undefined, factor: number): number | null {
  return value == null || !Number.isFinite(value) ? null : value * factor;
}

function trendPercent(current: number | null, past: number | null): number | null {
  if (current == null || past == null || past <= 0) return null;
  return ((current - past) / past) * 100;
}

function scopeFilterSql(scope: RepriceCardScope): SQL {
  const filters: SQL[] = [];
  if (scope.collectionGuid) filters.push(sql`c.guid = ${scope.collectionGuid}::uuid`);
  if (scope.scanIds) filters.push(sql`cc.guid = ANY(${uuidArraySql(scope.scanIds)})`);
  if (scope.cardIds) filters.push(sql`cc.id = ANY(${integerArraySql(scope.cardIds)})`);
  return filters.length === 0 ? sql`true` : sql.join(filters, sql` AND `);
}

function repriceableCardSql(orgId: string, scope: RepriceCardScope, onlyUnpriced: boolean): SQL {
  return sql`cc.org_id = ${orgId}
      AND ${onlyUnpriced ? sql`cc.rule_priced_at IS NULL` : inventoryCardSql(sql`cc.intake_lot_id`)}
      AND ${businessCardSql(sql`cc.collection_id`, sql`cc.location_id`)}
      AND ${scopeFilterSql(scope)}`;
}

export async function loadRepriceCardIds(
  runner: Runner,
  orgId: string,
  scope: RepriceScope,
): Promise<number[]> {
  const result = await runner.execute<{ id: number }>(sql`
    SELECT cc.id
    FROM ${collectionCards} cc
    JOIN collections c ON c.id = cc.collection_id AND c.is_deleted = false
    WHERE ${repriceableCardSql(orgId, scope, false)}
    ORDER BY cc.id
  `);
  return result.rows.map((row) => row.id);
}

export async function loadRepricePage(
  runner: Runner,
  orgId: string,
  pricing: OrgPricing,
  scope: RepriceCardScope,
  options: RepriceOptions,
  afterId: number,
  trendDays: ReadonlySet<number>,
): Promise<RepriceCardRow[]> {
  const fields = PRICE_SOURCE_FIELDS[pricing.source];
  const historyCard = {
    gameKey: sql`g.key`,
    lang: sql`cp.lang`,
    cardId: sql`cc.card_id`,
    isFoil: sql`cc.is_foil`,
    mainPriceApplies: mainPriceAppliesSql("cp", CC_ALIAS_SQL_COLUMNS, pricing.source),
  };
  const currentSourcePrice = sql`(CASE WHEN NOT ${historyCard.mainPriceApplies} THEN NULL
    WHEN cc.is_foil
    THEN ${sql.raw(`cp.${CARD_PRICE_COLUMNS[fields.priceFoil]}`)}
    ELSE ${sql.raw(`cp.${CARD_PRICE_COLUMNS[fields.price]}`)}
  END)`;
  const sourcePriceDaysAgo = (days: number) =>
    trendDays.has(days) ? cardSourcePriceDaysAgoSql(pricing, historyCard, days) : sql`NULL`;
  const result = await runner.execute(sql`
    SELECT cc.id, cc.guid, c.guid::text AS collection_guid, g.key AS game_key, cc.card_name, cc.card_set, cc.card_rarity,
      cc.card_collector_number, cc.is_foil, cc.foil_type, cc.stamp, cc.condition,
      lower(COALESCE(cc.language, cc.card_lang, c.lang)) AS copy_language,
      cc.sell_markup_percent, cc.sell_price_fixed, cc.sell_price_currency,
      cc.rule_sell_price, cc.rule_sell_currency, cc.rule_sell_rule_id, cc.rule_sell_limit, cc.rule_priced_at,
      cc.acquisition_cost, cc.acquisition_currency,
      ${joinedScannedCardPriceSql(pricing, CC_ALIAS_SQL_COLUMNS, "cp")} AS org_market,
      ${currentSourcePrice} AS current_source_price,
      ${sourcePriceDaysAgo(7)} AS source_price_7_days_ago,
      ${sourcePriceDaysAgo(30)} AS source_price_30_days_ago,
      cp.price AS tcg_price, cp.price_foil AS tcg_price_foil,
      cp.price_eur_foil AS cm_price_foil,
      ${cardPriceColumnsJsonSql("cp")} AS source_prices,
      cp.details,
      ${isInPricedLanguageSql("cp", CC_ALIAS_SQL_COLUMNS)} AS is_in_priced_language,
      ${options.holdLimits ? hasNewPriceRulesSql(sql`cc.id`, "cp") : sql`false`} AS has_new_price_rules
    FROM ${collectionCards} cc
    JOIN collections c ON c.id = cc.collection_id AND c.is_deleted = false
    JOIN games g ON g.id = c.game_id
    ${cardPricesJoinSql("cp", { gameKey: sql`g.key`, lang: sql`c.lang` }, CC_ALIAS_SQL_COLUMNS)}
    WHERE ${repriceableCardSql(orgId, scope, options.onlyUnpriced)}
      AND cc.id > ${afterId}
    ORDER BY cc.id
    LIMIT ${REPRICE_PAGE_SIZE}
  `);
  return result.rows as unknown as RepriceCardRow[];
}

function tcgplayerCopyPrices(row: RepriceCardRow, isFoil: boolean): TcgplayerCopyPrices {
  const details = row.details ?? {};
  if (row.stamp) {
    const stampPrices = details.stampPrices?.[row.stamp];
    return isFoil
      ? {
          market: stampPrices?.priceFoil ?? null,
          low: stampPrices?.lowPriceFoil ?? null,
          byCondition: stampPrices?.priceFoilByCondition,
          listingCounts: stampPrices?.listingCountFoilByCondition,
        }
      : {
          market: stampPrices?.price ?? null,
          low: stampPrices?.lowPrice ?? null,
          byCondition: stampPrices?.priceByCondition,
          listingCounts: stampPrices?.listingCountByCondition,
        };
  }
  const finishPrices =
    isFoil && row.foil_type ? details.finishPrices?.[row.foil_type.trim()] : undefined;
  if (finishPrices?.priceFoil != null) {
    return {
      market: finishPrices.priceFoil,
      low: finishPrices.lowPriceFoil ?? null,
      byCondition: finishPrices.priceFoilByCondition,
      listingCounts: finishPrices.listingCountFoilByCondition,
    };
  }
  if (!mainPriceAppliesToRow(row, isFoil)) {
    return { market: null, low: null, byCondition: undefined, listingCounts: undefined };
  }
  const range = isFoil ? details.priceRangeFoil : details.priceRange;
  return {
    market: range?.market ?? toNumberOrNull(isFoil ? row.tcg_price_foil : row.tcg_price),
    low: range?.low ?? null,
    byCondition: isFoil ? details.priceFoilByCondition : details.priceByCondition,
    listingCounts: isFoil ? details.listingCountFoilByCondition : details.listingCountByCondition,
  };
}

function emptyPricingInputs(): PricingInputValues {
  return Object.fromEntries(PRICING_INPUTS.map((input) => [input, null])) as PricingInputValues;
}

function pickedPrices(
  prices: Partial<Record<CardPriceKey, number | null>>,
  keys: readonly CardPriceKey[],
): Partial<Record<CardPriceKey, number | null>> {
  return Object.fromEntries(keys.map((key) => [key, prices[key] ?? null]));
}

function marketPricingInputs(
  row: RepriceCardRow,
  isFoil: boolean,
  factor: number,
): Partial<PricingInputValues> {
  const card = { ...row.source_prices, ...row.details };
  const finish = { isFoil, foilType: row.foil_type, stamp: row.stamp };
  return Object.fromEntries(
    PRICE_SOURCES.flatMap((source) =>
      Object.entries(PRICE_SOURCE_DEFINITIONS[source].pricingInputs)
        .filter(([input, figure]) => figure === "market" && !PRICING_INPUTS_READ_FROM_SOURCE_RECORDS.includes(input))
        .map(([input]) => [input, scaled(cardPriceFor(card, finish, source), factor)]),
    ),
  );
}

function mainPriceAppliesToRow(row: RepriceCardRow, isFoil: boolean): boolean {
  return mainPriceAppliesToFinish(row.details ?? {}, {
    isFoil,
    foilType: row.foil_type,
    stamp: row.stamp,
  });
}

function cardmarketCopyPrices(
  row: RepriceCardRow,
  isFoil: boolean,
): PlayingCardCardmarketPrice | null | undefined {
  const details = row.details ?? {};
  const { cardmarketPrice, cardmarketPriceFoil, foilOnlyFoilType } = details;
  const pricing = ADAPTERS_BY_GAME_KEY[row.game_key]?.cardmarket;
  if (row.stamp) {
    const stampPrices = details.stampPrices?.[row.stamp];
    return isFoil ? stampPrices?.cardmarketPriceFoil : stampPrices?.cardmarketPrice;
  }
  if (!isFoil && foilOnlyFoilType) return null;
  if (isFoil && foilOnlyFoilType && row.foil_type?.trim() === foilOnlyFoilType) {
    const onlyFinishPrice = foilOnlyCardmarketPrice(
      pricing,
      details,
      cardmarketPrice,
      cardmarketPriceFoil,
    );
    if (onlyFinishPrice) return onlyFinishPrice;
  }
  if (isFoil && pricing?.foilColumnFoilType && row.foil_type?.trim() === pricing.foilColumnFoilType) {
    return cardmarketPriceFoil;
  }
  if (!mainPriceAppliesToRow(row, isFoil)) return null;
  if (isFoil && row.cm_price_foil === null) return null;
  return isFoil ? cardmarketPriceFoil : cardmarketPrice;
}

function withAllLanguagesPricesOnly(row: RepriceCardRow): RepriceCardRow {
  return {
    ...row,
    tcg_price: null,
    tcg_price_foil: null,
    source_prices: row.source_prices && pickedPrices(row.source_prices, ALL_LANGUAGES_PRICE_KEYS),
    details: row.details && allLanguagesPricesOf(row.details),
  };
}

export function repriceInputsFromRow(
  loadedRow: RepriceCardRow,
  pricing: OrgPricing,
  currency: string,
): RepriceCardInputs {
  const row =
    loadedRow.is_in_priced_language === false ? withAllLanguagesPricesOnly(loadedRow) : loadedRow;
  const isFoil = row.is_foil === true;
  const condition: CardCondition | null = row.condition ? toCardCondition(row.condition) : null;
  const factor = conditionFactor(condition, pricing.conditionMultipliers);
  const tcgplayer = tcgplayerCopyPrices(row, isFoil);
  const cardmarket = cardmarketCopyPrices(row, isFoil);
  const prices = {
    ...emptyPricingInputs(),
    orgMarket: toNumberOrNull(row.org_market),
    tcgMarket: scaled(tcgplayer.market, factor),
    tcgLow: scaled(tcgplayer.low, factor),
    tcgConditionMarket: tcgplayer.byCondition?.[condition ?? "NM"] ?? null,
    cmLow: scaled(cardmarket?.low, factor),
    cmTrend: scaled(cardmarket?.trend, factor),
    cmAvg7: scaled(cardmarket?.avg7, factor),
    cmAvg30: scaled(cardmarket?.avg30, factor),
    ...marketPricingInputs(row, isFoil, factor),
  } satisfies PricingInputValues;
  const currentSourcePrice = toNumberOrNull(row.current_source_price);
  return {
    gameKey: row.game_key,
    collectionGuid: row.collection_guid ?? null,
    setCode: row.card_set,
    rarity: row.card_rarity,
    isFoil,
    condition,
    language: row.copy_language ?? null,
    prices,
    listingCount: tcgplayer.listingCounts?.[condition ?? "NM"] ?? null,
    trendPercent: {
      7: trendPercent(currentSourcePrice, toNumberOrNull(row.source_price_7_days_ago)),
      30: trendPercent(currentSourcePrice, toNumberOrNull(row.source_price_30_days_ago)),
    },
    cost: row.acquisition_currency === currency ? toNumberOrNull(row.acquisition_cost) : null,
  };
}

export function repricedSellRule(
  currentRule: CardSellRule,
  result: PricingRuleResult | null,
  currency: string,
  pinnedPrice: { price: number | null } | null,
): CardSellRule {
  return {
    ...currentRule,
    markupPercent: null,
    fixedPrice: pinnedPrice ? pinnedPrice.price : currentRule.fixedPrice,
    fixedCurrency: pinnedPrice
      ? pinnedPrice.price == null
        ? null
        : currency
      : currentRule.fixedCurrency,
    rulePrice: result?.price ?? null,
    ruleCurrency: result ? currency : null,
  };
}

export function heldPriceOf(
  row: Pick<
    RepriceCardRow,
    "id" | "has_new_price_rules" | "rule_priced_at" | "rule_sell_price" | "rule_sell_currency" | "sell_price_fixed" | "sell_price_currency"
  >,
  result: PricingRuleResult | null,
  previousPrice: number | null,
  nextPrice: number | null,
  currency: string,
  limits: PriceWarningSettings | null | undefined,
): HeldPrice | null {
  if (row.has_new_price_rules || !limits || !result || previousPrice == null || nextPrice == null) return null;
  const isPricedByRule =
    row.rule_priced_at != null && row.rule_sell_price != null && row.rule_sell_currency === currency;
  const hasFixedPrice = row.sell_price_fixed != null && row.sell_price_currency === currency;
  if (!isPricedByRule || hasFixedPrice || !reachesPriceChangeLimit(previousPrice, nextPrice, limits)) return null;
  return { id: row.id, previousPrice, nextPrice, ruleId: result.ruleId, limit: result.limit };
}

function keepLargestChanges(changes: RepriceChange[], limit: number): RepriceChange[] {
  const delta = (change: RepriceChange) =>
    Math.abs((change.nextPrice ?? 0) - (change.previousPrice ?? 0));
  return changes.sort((a, b) => delta(b) - delta(a)).slice(0, limit);
}

export async function writeRuleUpdates(
  runner: Runner,
  orgId: string,
  updates: RepriceRuleUpdate[],
  pricedAt: Date,
): Promise<void> {
  for (let i = 0; i < updates.length; i += REPRICE_UPDATE_CHUNK_SIZE) {
    const values = sql.join(
      updates
        .slice(i, i + REPRICE_UPDATE_CHUNK_SIZE)
        .map(
          (update) =>
            sql`(${update.id}::int, ${update.price}::float8, ${update.currency}::text, ${update.ruleId}::text, ${update.limit}::text)`,
        ),
      sql`, `,
    );
    await runner.execute(sql`
      UPDATE ${collectionCards} AS cc
      SET rule_sell_price = v.price,
        rule_sell_currency = v.currency,
        rule_sell_rule_id = v.rule_id,
        rule_sell_limit = v.rule_limit,
        rule_priced_at = ${pricedAt}
      FROM (VALUES ${values}) AS v(id, price, currency, rule_id, rule_limit)
      WHERE cc.id = v.id AND cc.org_id = ${orgId}
    `);
  }
}

export async function pinFixedSellPrices(
  runner: Runner,
  orgId: string,
  conversions: RepriceMarginConversion[],
  currency: string,
): Promise<void> {
  for (let i = 0; i < conversions.length; i += REPRICE_UPDATE_CHUNK_SIZE) {
    const values = sql.join(
      conversions
        .slice(i, i + REPRICE_UPDATE_CHUNK_SIZE)
        .map((conversion) => sql`(${conversion.id}::int, ${conversion.fixedPrice}::float8)`),
      sql`, `,
    );
    await runner.execute(sql`
      UPDATE ${collectionCards} AS cc
      SET sell_price_fixed = v.fixed_price,
        sell_price_currency = CASE WHEN v.fixed_price IS NULL THEN NULL ELSE ${currency}::text END,
        sell_markup_percent = NULL
      FROM (VALUES ${values}) AS v(id, fixed_price)
      WHERE cc.id = v.id AND cc.org_id = ${orgId}
    `);
  }
}

export async function markOrgRepriced(runner: Runner, orgId: string, repricedAt: Date): Promise<void> {
  await runner.execute(sql`
    UPDATE ${orgSettings}
    SET sell_config = jsonb_set(COALESCE(sell_config, '{}'::jsonb), '{lastRepricedAt}', to_jsonb(${repricedAt.toISOString()}::text))
    WHERE org_id = ${orgId}
  `);
}

async function recordAutoRepriceRun(runner: Runner, orgId: string, run: AutoRepriceRun): Promise<void> {
  await runner.execute(sql`
    UPDATE ${orgSettings}
    SET sell_config = jsonb_set(COALESCE(sell_config, '{}'::jsonb), '{lastAutoReprice}', ${JSON.stringify(run)}::jsonb)
    WHERE org_id = ${orgId}
  `);
}

export async function loadEffectiveSellPrices(
  runner: Runner,
  orgId: string,
  pricing: OrgPricing,
  config: SellPriceConfig,
  scanIds: string[],
): Promise<Map<string, EffectiveSellPrice>> {
  const currency = PRICE_SOURCE_FIELDS[pricing.source].currency;
  const options: RepriceOptions = { apply: false, onlyUnpriced: false, changeSource: "manual", audit: null };
  const prices = new Map<string, EffectiveSellPrice>();
  let afterId = 0;
  for (;;) {
    const rows = await loadRepricePage(runner, orgId, pricing, { scanIds }, options, afterId, new Set());
    if (rows.length === 0) break;
    afterId = rows[rows.length - 1].id;
    for (const row of rows) {
      const inputs = repriceInputsFromRow(row, pricing, currency);
      const rule = toSellRule({
        sellMarkupPercent: row.sell_markup_percent,
        sellPriceFixed: row.sell_price_fixed,
        sellPriceCurrency: row.sell_price_currency,
        ruleSellPrice: row.rule_sell_price,
        ruleSellCurrency: row.rule_sell_currency,
      });
      prices.set(row.guid, { row, price: cardSellPrice(inputs.prices.orgMarket, rule, config, currency) });
    }
    if (rows.length < REPRICE_PAGE_SIZE) break;
  }
  return prices;
}

export function pricingRuleTrendDays(rules: PricingRule[]): Set<number> {
  return new Set(
    rules
      .filter(
        (rule) =>
          rule.isEnabled &&
          (rule.match.minTrendPercent != null || rule.match.maxTrendPercent != null),
      )
      .map((rule) => rule.match.trendDays),
  );
}

function isWholeOrgReprice(scope: RepriceScope, options: RepriceOptions): boolean {
  return options.apply && !scope.collectionGuid && !scope.scanIds && !options.onlyUnpriced;
}

export async function runReprice(
  runner: Runner,
  orgId: string,
  pricing: OrgPricing,
  config: SellPriceConfig,
  scope: RepriceScope,
  options: RepriceOptions,
): Promise<RepriceSummary> {
  const pricedAt = new Date();
  const summary = await repricePages(
    (work) => work(runner, options.audit),
    orgId,
    pricing,
    config,
    scope,
    options,
    pricedAt,
  );
  if (options.apply) await acceptRepricedSellPrices(runner, orgId, pricedAt);
  if (isWholeOrgReprice(scope, options)) await markOrgRepriced(runner, orgId, pricedAt);
  return summary;
}

export function repriceQueuedCards(
  tx: Transaction,
  audit: AuditRecorder,
  orgId: string,
  { cardIds, pricing, config, keepScanIds, runId, pricedAt }: QueuedRepriceCards,
): Promise<RepriceSummary> {
  return repricePages(
    (work) => work(tx, audit),
    orgId,
    pricing,
    config,
    { cardIds },
    {
      apply: true,
      onlyUnpriced: false,
      changeSource: "reprice",
      audit,
      keptScanIds: new Set(keepScanIds),
      ...(runId ? { runId } : {}),
    },
    pricedAt,
  );
}

async function repricePages(
  runPage: RepricePageRunner,
  orgId: string,
  pricing: OrgPricing,
  config: SellPriceConfig,
  scope: RepriceCardScope,
  options: RepriceOptions,
  pricedAt: Date,
): Promise<RepriceSummary> {
  const { apply } = options;
  const rules = sellPricingRules(config);
  const trendDays = pricingRuleTrendDays(rules);
  const currency = PRICE_SOURCE_FIELDS[pricing.source].currency;
  const ruleCounts = new Map<string, number>();
  const ruleChangedCounts = new Map<string, number>();
  let changes: RepriceChange[] = [];
  const summary: RepriceSummary = {
    currency,
    cardCount: 0,
    changedCount: 0,
    unmatchedCount: 0,
    totalBefore: 0,
    totalAfter: 0,
    ruleCounts: [],
    changes: [],
    isApplied: apply,
  };
  const changeContext = {
    currency,
    source: options.changeSource,
    ruleNames: pricingRuleNames(config),
    runId: options.runId,
  };
  let afterId = 0;
  for (;;) {
    const pageSize = await runPage(async (runner, audit) => {
      const rows = await loadRepricePage(runner, orgId, pricing, scope, options, afterId, trendDays);
      if (rows.length === 0) return 0;
      afterId = rows[rows.length - 1].id;
      const changedCountBefore = summary.changedCount;
      const valueChangeBefore = summary.totalAfter - summary.totalBefore;
      const updates: RepriceRuleUpdate[] = [];
      const priceChanges: CardPriceChangeInsert[] = [];
      const conversions: RepriceMarginConversion[] = [];
      const heldPrices: HeldPrice[] = [];
      for (const row of rows) {
        const inputs = repriceInputsFromRow(row, pricing, currency);
        const result = evaluatePricingRules(inputs, rules, currency);
        const currentRule = toSellRule({
          sellMarkupPercent: row.sell_markup_percent,
          sellPriceFixed: row.sell_price_fixed,
          sellPriceCurrency: row.sell_price_currency,
          ruleSellPrice: row.rule_sell_price,
          ruleSellCurrency: row.rule_sell_currency,
        });
        const previousPrice = cardSellPrice(inputs.prices.orgMarket, currentRule, config, currency);
        const keepsCurrentPrice =
          previousPrice != null && (options.keptScanIds?.has(row.guid) ?? false);
        const convertsMargin = currentRule.markupPercent != null || keepsCurrentPrice;
        const nextRule = repricedSellRule(
          currentRule,
          result,
          currency,
          convertsMargin ? { price: previousPrice } : null,
        );
        if (convertsMargin) conversions.push({ id: row.id, fixedPrice: previousPrice });
        const nextPrice = cardSellPrice(inputs.prices.orgMarket, nextRule, config, currency);
        const heldPrice = convertsMargin
          ? null
          : heldPriceOf(row, result, previousPrice, nextPrice, currency, options.holdLimits);
        if (heldPrice && result) {
          heldPrices.push(heldPrice);
          summary.cardCount += 1;
          summary.totalBefore += heldPrice.previousPrice;
          summary.totalAfter += heldPrice.previousPrice;
          ruleCounts.set(result.ruleId, (ruleCounts.get(result.ruleId) ?? 0) + 1);
          continue;
        }
        summary.cardCount += 1;
        summary.totalBefore += previousPrice ?? 0;
        summary.totalAfter += nextPrice ?? 0;
        if (result) ruleCounts.set(result.ruleId, (ruleCounts.get(result.ruleId) ?? 0) + 1);
        else summary.unmatchedCount += 1;
        if (isSellPriceChange(previousPrice, nextPrice)) {
          const wasPricedBefore = options.onlyUnpriced && row.rule_sell_rule_id != null;
          priceChanges.push(
            cardPriceChangeFromRow(
              row,
              { previousPrice, nextPrice, ruleId: result?.ruleId ?? null },
              wasPricedBefore ? { ...changeContext, source: "reprice" } : changeContext,
            ),
          );
          summary.changedCount += 1;
          if (result) {
            ruleChangedCounts.set(result.ruleId, (ruleChangedCounts.get(result.ruleId) ?? 0) + 1);
          }
          changes.push({
            scanId: row.guid,
            name: row.card_name ?? "",
            setCode: row.card_set,
            collectorNumber: row.card_collector_number,
            isFoil: inputs.isFoil,
            condition: inputs.condition,
            previousPrice,
            nextPrice,
            ruleId: result?.ruleId ?? null,
          });
          if (changes.length > REPRICE_PREVIEW_MAX_ROWS * REPRICE_CHANGES_TRIM_FACTOR) {
            changes = keepLargestChanges(changes, REPRICE_PREVIEW_MAX_ROWS);
          }
        }
        const ruleId = result?.ruleId ?? null;
        if (
          row.rule_priced_at == null ||
          nextRule.rulePrice !== row.rule_sell_price ||
          nextRule.ruleCurrency !== row.rule_sell_currency ||
          ruleId !== row.rule_sell_rule_id ||
          (result?.limit ?? null) !== (row.rule_sell_limit ?? null)
        ) {
          updates.push({
            id: row.id,
            price: nextRule.rulePrice,
            currency: nextRule.ruleCurrency,
            ruleId,
            limit: result?.limit ?? null,
          });
        }
      }
      if (apply) {
        await writeRuleUpdates(runner, orgId, updates, pricedAt);
        await pinFixedSellPrices(runner, orgId, conversions, currency);
        await replaceHeldPrices(runner, orgId, rows.map((row) => row.id), heldPrices, currency, pricedAt);
        if (audit) await recordCardPriceChanges(audit, priceChanges);
        await options.onPageRepriced?.(runner, {
          changedCount: summary.changedCount - changedCountBefore,
          valueChange: summary.totalAfter - summary.totalBefore - valueChangeBefore,
          heldCount: heldPrices.length,
        });
      }
      return rows.length;
    });
    if (pageSize < REPRICE_PAGE_SIZE) break;
  }
  summary.totalBefore = Math.round(summary.totalBefore * 100) / 100;
  summary.totalAfter = Math.round(summary.totalAfter * 100) / 100;
  summary.ruleCounts = [...ruleCounts].map(([ruleId, count]) => ({
    ruleId,
    count,
    changedCount: ruleChangedCounts.get(ruleId) ?? 0,
  }));
  summary.changes = keepLargestChanges(changes, REPRICE_PREVIEW_MAX_ROWS);
  if (apply && summary.changedCount > 0 && options.runId) summary.runId = options.runId;
  return summary;
}

function autoRepriceHoldLimits(orgId: string, config: SellPriceConfig): PriceWarningSettings | null {
  const canReviewHeldPrices = (["pricingPipeline", "priceWarnings", "priceChangeApprovals"] as const).every((flag) =>
    isFeatureEnabled(flag, { orgId, isStaff: false }),
  );
  const { priceWarnings } = config;
  return canReviewHeldPrices && priceWarnings.isEnabled && priceWarnings.holdsLargeChanges ? priceWarnings : null;
}

export async function autoRepriceOrg(
  orgId: string,
  progress: AutoRepriceProgress,
): Promise<RepriceSummary | null> {
  const context = await backgroundWorkDb.transaction(async (tx) =>
    (await orgHasFeature(tx, orgId, "businessTools"))
      ? { config: await loadSellPriceConfig(tx, orgId), pricing: await loadOrgPricing(tx, orgId) }
      : null,
  );
  if (!context) return null;
  const scope: RepriceScope = {};
  const options: RepriceOptions = {
    apply: true,
    onlyUnpriced: false,
    changeSource: "autoReprice",
    audit: null,
    holdLimits: autoRepriceHoldLimits(orgId, context.config),
    onPageRepriced: progress.onPageRepriced,
  };
  const pricedAt = new Date();
  const repriced = await repricePages(
    async (work) => {
      const page = await backgroundWorkDb.transaction((tx) => work(tx, automaticAuditRecorder(tx, orgId)));
      await setTimeout(PRICE_SYNC_FOLLOW_UP_PAGE_PAUSE_MS);
      return page;
    },
    orgId,
    context.pricing,
    context.config,
    scope,
    options,
    pricedAt,
  );
  const result: RepriceSummary = {
    ...repriced,
    changedCount: repriced.changedCount + progress.earlier.changedCount,
    totalBefore:
      Math.round((repriced.totalBefore - progress.earlier.valueChange) * 100) / 100,
  };
  await backgroundWorkDb.transaction(async (tx) => {
    await markOrgRepriced(tx, orgId, pricedAt);
    await progress.onRepriced(tx);
    if (result.changedCount > 0) {
      await recordAutoRepriceRun(tx, orgId, {
        repricedAt: pricedAt.toISOString(),
        changedCount: result.changedCount,
      });
      await logActivity(automaticAuditRecorder(tx, orgId), {
        action: "cards.repriced",
        summary: `${result.changedCount}`,
        details: {
          count: result.changedCount,
          totalBefore: result.totalBefore,
          totalAfter: result.totalAfter,
          currency: result.currency,
          isAutomatic: true,
        },
      });
    }
  });
  if (result.changedCount > 0) {
    try {
      await notifyAutoRepriced(orgId, result.changedCount);
    } catch (err) {
      console.error("[reprice] Auto-reprice push notification failed for org", orgId, err);
    }
  }
  return result;
}
