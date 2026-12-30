import {
  CARDMARKET_CONDITION_OF_US_CONDITION,
  DEFAULT_CONDITION_SCALE,
  toConditionScale,
  type CardStatsAggregate,
  type CollectionCardsSummary,
  type ConditionScale,
  type FeatureFlagAudience,
} from "@magic-vault/shared";
import { sql, type SQL } from "drizzle-orm";
import type { Context } from "hono";
import { isPlatformStaff, type AppEnv } from "../middleware/auth";
import { isFeatureEnabled } from "./feature-flags";

export function acceptsCardmarketConditions(audience: FeatureFlagAudience): boolean {
  return isFeatureEnabled("cardmarketConditions", audience);
}

export function cardStatsForConditionScaleAudience(
  stats: CardStatsAggregate,
  showsCardmarketConditions: boolean,
): CardStatsAggregate {
  if (showsCardmarketConditions) return stats;
  const statsWithoutCardmarketConditions = { ...stats };
  delete statsWithoutCardmarketConditions.cardmarketConditions;
  return statsWithoutCardmarketConditions;
}

export function cardsSummaryForConditionScaleAudience(
  summary: CollectionCardsSummary,
  showsCardmarketConditions: boolean,
): CollectionCardsSummary {
  return {
    ...summary,
    all: cardStatsForConditionScaleAudience(summary.all, showsCardmarketConditions),
    filtered: cardStatsForConditionScaleAudience(summary.filtered, showsCardmarketConditions),
  };
}

export function effectiveConditionScale(storedScale: unknown, audience: FeatureFlagAudience): ConditionScale {
  return acceptsCardmarketConditions(audience) ? toConditionScale(storedScale) : DEFAULT_CONDITION_SCALE;
}

export function cardmarketConditionSql(alias: string): SQL {
  const table = sql.raw(alias);
  const cases = Object.entries(CARDMARKET_CONDITION_OF_US_CONDITION).map(
    ([condition, grade]) => sql`WHEN ${condition}::text THEN ${grade}::text`,
  );
  return sql`COALESCE(${table}.cardmarket_condition, CASE ${table}.condition ${sql.join(cases, sql` `)} ELSE 'NM' END)`;
}

export function conditionGradeSql(alias: string, scale: ConditionScale): SQL {
  return scale === "cardmarket" ? cardmarketConditionSql(alias) : sql`${sql.raw(alias)}.condition`;
}

export async function cardQueryParamsForConditionScaleAudience(c: Context<AppEnv>): Promise<Record<string, string>> {
  const params = c.req.query();
  if (params.conditionScale === undefined || (await requestAcceptsCardmarketConditions(c))) return params;
  const paramsWithoutConditionScale = { ...params };
  delete paramsWithoutConditionScale.conditionScale;
  return paramsWithoutConditionScale;
}

export async function requestAcceptsCardmarketConditions(c: Context<AppEnv>): Promise<boolean> {
  return acceptsCardmarketConditions({ orgId: c.get("orgId"), isStaff: await isPlatformStaff(c.get("userId")) });
}
