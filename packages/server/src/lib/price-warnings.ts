import {
  PRICE_SOURCE_FIELDS,
  PRICE_WARNINGS_PAGE_SIZE,
  type PriceWarningPage,
  type PriceWarningsReviewedInput,
  type PriceWarningSummary,
} from "@magic-vault/shared";
import { eq, sql, type SQL } from "drizzle-orm";
import { db, type Transaction } from "../db";
import { cardPriceWatches, orgSettings } from "../db/schema";
import { loadCardSellPrices, loadSellPriceConfig } from "./card-pricing";
import { cardPricesJoinSql, conditionFactorSql, joinedScannedCardPriceSql } from "./card-price-sql";
import { CC_ALIAS_SQL_COLUMNS } from "./constants/card-prices";
import { PRICE_WATCH_PAGE_SIZE } from "./constants/price-warnings";
import { isFeatureEnabled } from "./feature-flags";
import type { PriceWarningRow, PriceWatchCheck, PriceWatchPageRow } from "./interfaces/price-warnings";
import { businessCardSql, inventoryCardSql } from "./inventory-sql";
import { orgHasFeature } from "./plan-config";
import { loadOrgPricing } from "./price-source";
import { notifyPriceWarnings } from "./push-notifications/notify";
import { uuidArraySql } from "./sql-arrays";
import { containsLikePattern } from "./sql-like";

type Runner = Transaction | typeof db;

function changeReachesLimitSql(previous: SQL, next: SQL, { settings }: PriceWatchCheck): SQL {
  const difference = sql`ABS(${next} - ${previous})`;
  const limits: SQL[] = [];
  if (settings.percent != null) {
    limits.push(sql`(${previous} > 0 AND ${difference} * 100 >= ${settings.percent}::numeric * ${previous})`);
  }
  if (settings.amount != null) limits.push(sql`${difference} >= ${settings.amount}::numeric`);
  if (limits.length === 0) return sql`false`;
  return sql`COALESCE(
    ${next} <> ${previous}
      AND GREATEST(${previous}, ${next}) >= ${settings.minPrice}::numeric
      AND (${sql.join(limits, sql` OR `)}),
    false)`;
}

async function checkPriceWatchPage(
  runner: Runner,
  check: PriceWatchCheck,
  checkedAt: string,
  afterId: number,
): Promise<PriceWatchPageRow> {
  const { orgId, pricing } = check;
  const { currency } = PRICE_SOURCE_FIELDS[pricing.source];
  const result = await runner.execute<PriceWatchPageRow>(sql`
    WITH priced AS (
      SELECT cc.id,
        ROUND((${joinedScannedCardPriceSql(pricing, CC_ALIAS_SQL_COLUMNS, "cp")})::numeric, 2) AS price,
        CASE WHEN cc.rule_sell_currency = ${currency}
            AND cc.sell_markup_percent IS NULL
            AND (cc.sell_price_fixed IS NULL OR cc.sell_price_currency IS DISTINCT FROM ${currency})
          THEN ROUND(cc.rule_sell_price::numeric, 2) END AS sell_price,
        concat_ws('|', ${pricing.source}::text, cc.card_id, COALESCE(cc.card_lang, c.lang), cc.is_foil,
          COALESCE(cc.foil_type, ''), COALESCE(cc.stamp, ''), cc.condition,
          ${conditionFactorSql(sql`cc.condition`, pricing.conditionMultipliers)}) AS priced_as
      FROM collection_cards cc
      JOIN collections c ON c.id = cc.collection_id AND c.is_deleted = false
      JOIN games g ON g.id = c.game_id
      ${cardPricesJoinSql("cp", { gameKey: sql`g.key`, lang: sql`c.lang` }, CC_ALIAS_SQL_COLUMNS)}
      WHERE cc.org_id = ${orgId}
        AND cc.id > ${afterId}
        AND ${inventoryCardSql(sql`cc.intake_lot_id`)}
        AND ${businessCardSql(sql`cc.collection_id`, sql`cc.location_id`)}
      ORDER BY cc.id
      LIMIT ${PRICE_WATCH_PAGE_SIZE}
    ), compared AS (
      SELECT p.id, p.priced_as,
        COALESCE(ROUND(w.reviewed_price::numeric, 2), p.price) AS reviewed_price,
        COALESCE(p.price, ROUND(w.current_price::numeric, 2)) AS current_price,
        CASE WHEN p.sell_price IS NOT NULL
          THEN COALESCE(ROUND(w.reviewed_sell_price::numeric, 2), p.sell_price) END AS reviewed_sell_price,
        p.sell_price AS current_sell_price,
        w.warned_at
      FROM priced p
      LEFT JOIN card_price_watches w ON w.collection_card_id = p.id AND w.priced_as = p.priced_as
    ), saved AS (
      INSERT INTO card_price_watches AS watch (
        collection_card_id, org_id, priced_as, currency, reviewed_price, current_price,
        reviewed_sell_price, current_sell_price, warned_at
      )
      SELECT id, ${orgId}, priced_as, ${currency}, reviewed_price, current_price,
        reviewed_sell_price, current_sell_price,
        CASE WHEN ${changeReachesLimitSql(sql`reviewed_price`, sql`current_price`, check)}
            OR ${changeReachesLimitSql(sql`reviewed_sell_price`, sql`current_sell_price`, check)}
          THEN COALESCE(warned_at, ${checkedAt}::timestamp) END
      FROM compared
      ORDER BY id
      ON CONFLICT (collection_card_id) DO UPDATE SET
        priced_as = excluded.priced_as,
        currency = excluded.currency,
        reviewed_price = excluded.reviewed_price,
        current_price = excluded.current_price,
        reviewed_sell_price = excluded.reviewed_sell_price,
        current_sell_price = excluded.current_sell_price,
        warned_at = excluded.warned_at
      WHERE (
        watch.priced_as, watch.currency, watch.reviewed_price, watch.current_price,
        watch.reviewed_sell_price, watch.current_sell_price, watch.warned_at
      ) IS DISTINCT FROM (
        excluded.priced_as, excluded.currency, excluded.reviewed_price, excluded.current_price,
        excluded.reviewed_sell_price, excluded.current_sell_price, excluded.warned_at
      )
      RETURNING warned_at
    )
    SELECT (SELECT max(id) FROM priced) AS last_id,
      (SELECT count(*)::int FROM priced) AS card_count,
      (SELECT count(*)::int FROM saved WHERE warned_at = ${checkedAt}::timestamp) AS new_warning_count
  `);
  return result.rows[0]!;
}

export async function checkOrgPriceWatches(runner: Runner, check: PriceWatchCheck): Promise<number> {
  const checkedAt = new Date().toISOString();
  let afterId = 0;
  let newWarningCount = 0;
  for (;;) {
    const page = await checkPriceWatchPage(runner, check, checkedAt, afterId);
    newWarningCount += page.new_warning_count;
    if (page.last_id == null || page.card_count < PRICE_WATCH_PAGE_SIZE) return newWarningCount;
    afterId = page.last_id;
  }
}

export function applyPriceWarningSettingsInBackground(check: PriceWatchCheck): void {
  const work = check.settings.isEnabled
    ? checkOrgPriceWatches(db, check)
    : db.delete(cardPriceWatches).where(eq(cardPriceWatches.orgId, check.orgId));
  void Promise.resolve(work).catch((error: unknown) =>
    console.error("[price-warnings] Applying settings failed for org", check.orgId, error),
  );
}

export async function acceptRepricedSellPrices(
  runner: Runner,
  orgId: string,
  pricedAt: Date,
): Promise<void> {
  await runner.execute(sql`
    UPDATE card_price_watches AS w
    SET reviewed_sell_price = cc.rule_sell_price, current_sell_price = cc.rule_sell_price
    FROM collection_cards cc
    WHERE w.org_id = ${orgId}
      AND cc.id = w.collection_card_id
      AND cc.org_id = ${orgId}
      AND cc.rule_priced_at = ${pricedAt}
  `);
}

const VISIBLE_WARNINGS_FROM = (orgId: string): SQL => sql`
  FROM card_price_watches w
  JOIN collection_cards cc ON cc.id = w.collection_card_id AND cc.org_id = ${orgId}
  JOIN collections c ON c.id = cc.collection_id AND c.is_deleted = false
  WHERE w.org_id = ${orgId}
    AND w.warned_at IS NOT NULL
    AND ${inventoryCardSql(sql`cc.intake_lot_id`)}
    AND ${businessCardSql(sql`cc.collection_id`, sql`cc.location_id`)}`;

export async function loadPriceWarningSummary(
  tx: Transaction,
  orgId: string,
): Promise<PriceWarningSummary> {
  const result = await tx.execute<{ count: number; latest_warned_at: string | null }>(sql`
    SELECT count(*)::int AS count,
      to_char(max(w.warned_at), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS latest_warned_at
    ${VISIBLE_WARNINGS_FROM(orgId)}
  `);
  const row = result.rows[0]!;
  return { count: row.count, latestWarnedAt: row.latest_warned_at };
}

export async function loadPriceWarningPage(
  tx: Transaction,
  orgId: string,
  page: number,
  search: string,
): Promise<PriceWarningPage> {
  const searchFilter = search ? sql`AND cc.card_name ILIKE ${containsLikePattern(search)}` : sql``;
  const count = await tx.execute<{ total: number }>(sql`
    SELECT count(*)::int AS total ${VISIBLE_WARNINGS_FROM(orgId)} ${searchFilter}
  `);
  const result = await tx.execute<PriceWarningRow>(sql`
    SELECT cc.guid::text AS scan_id, c.guid::text AS collection_guid, cc.card_name, cc.card_set,
      cc.card_collector_number, cc.is_foil, cc.condition, w.reviewed_price, w.current_price,
      w.reviewed_sell_price, w.currency,
      (cc.sell_price_fixed IS NOT NULL AND cc.sell_price_currency = w.currency) AS has_fixed_sell_price,
      to_char(w.warned_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS warned_at
    ${VISIBLE_WARNINGS_FROM(orgId)} ${searchFilter}
    ORDER BY GREATEST(
        ABS(w.current_price - w.reviewed_price),
        ABS(w.current_sell_price - w.reviewed_sell_price)
      ) DESC NULLS LAST, cc.id
    LIMIT ${PRICE_WARNINGS_PAGE_SIZE}
    OFFSET ${(page - 1) * PRICE_WARNINGS_PAGE_SIZE}
  `);
  const sellPrices = await loadCardSellPrices(
    tx,
    orgId,
    result.rows.map((row) => row.scan_id),
  );
  return {
    entries: result.rows.map((row) => ({
      scanId: row.scan_id,
      collectionGuid: row.collection_guid,
      cardName: row.card_name ?? "",
      setCode: row.card_set,
      collectorNumber: row.card_collector_number,
      isFoil: row.is_foil,
      condition: row.condition,
      previousPrice: row.reviewed_price,
      nextPrice: row.current_price,
      previousSellPrice: row.reviewed_sell_price,
      sellPrice: sellPrices.get(row.scan_id) ?? null,
      hasFixedSellPrice: row.has_fixed_sell_price,
      currency: row.currency,
      warnedAt: row.warned_at,
    })),
    total: count.rows[0]!.total,
    page,
    pageSize: PRICE_WARNINGS_PAGE_SIZE,
  };
}

export async function markPriceWarningsReviewed(
  tx: Transaction,
  orgId: string,
  input: PriceWarningsReviewedInput,
): Promise<number> {
  const reviewed =
    "scanIds" in input
      ? sql`EXISTS (
          SELECT 1 FROM collection_cards cc
          WHERE cc.id = w.collection_card_id
            AND cc.org_id = ${orgId}
            AND cc.guid = ANY(${uuidArraySql(input.scanIds)})
        )`
      : sql`w.warned_at <= ${input.warnedUpTo}::timestamp`;
  const result = await tx.execute(sql`
    UPDATE card_price_watches AS w
    SET reviewed_price = w.current_price,
      reviewed_sell_price = w.current_sell_price,
      warned_at = NULL
    WHERE w.org_id = ${orgId} AND w.warned_at IS NOT NULL AND ${reviewed}
  `);
  return result.rowCount ?? 0;
}

export async function checkOrgPriceWarningsAfterPriceSync(orgId: string): Promise<number> {
  if (!isFeatureEnabled("priceWarnings", { orgId, isStaff: true })) return 0;
  const check = await db.transaction(async (tx) => {
    if (!(await orgHasFeature(tx, orgId, "businessTools"))) return null;
    const settings = (await loadSellPriceConfig(tx, orgId)).priceWarnings;
    return settings.isEnabled ? { orgId, settings, pricing: await loadOrgPricing(tx, orgId) } : null;
  });
  if (!check) return 0;
  const newWarningCount = await checkOrgPriceWatches(db, check);
  if (newWarningCount > 0) {
    try {
      await notifyPriceWarnings(orgId, newWarningCount);
    } catch (err) {
      console.error("[price-warnings] Push notification failed for org", orgId, err);
    }
  }
  return newWarningCount;
}

export async function checkPriceWarningsAfterPriceSync(log: (message: string) => void): Promise<void> {
  const orgs = await db
    .select({ orgId: orgSettings.orgId })
    .from(orgSettings)
    .where(sql`${orgSettings.sellConfig} -> 'priceWarnings' ->> 'isEnabled' = 'true'`);
  let newWarnings = 0;
  let failedOrgs = 0;
  for (const { orgId } of orgs) {
    try {
      newWarnings += await checkOrgPriceWarningsAfterPriceSync(orgId);
    } catch (err) {
      failedOrgs += 1;
      console.error("[price-warnings] Price check failed for org", orgId, err);
    }
  }
  log(`Price warnings: ${orgs.length} orgs checked, ${newWarnings} new warnings, ${failedOrgs} failed.`);
}
