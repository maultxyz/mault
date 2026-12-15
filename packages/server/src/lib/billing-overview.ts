import { sql } from "drizzle-orm";
import type { Transaction } from "../db";
import {
  collections,
  ledRules,
  notificationRules,
  orgBilling,
  orgDailyScanUsage,
  storageLocations,
} from "../db/schema";
import { ledRuleHasLightsSql, ledRuleHasSoundSql } from "../routes/led-rules/shared";
import type { BillingOverview, BillingOverviewRow } from "./interfaces/billing-overview";
import { todayUtc } from "./scan-usage";

export async function loadBillingOverview(
  tx: Transaction,
  orgId: string,
): Promise<BillingOverview> {
  const today = todayUtc();
  const firstDayOfMonth = `${today.slice(0, 7)}-01`;
  const result = await tx.execute(sql`
    SELECT
      ob.plan, ob.status, ob.cancel_at_period_end,
      (extract(epoch FROM ob.current_period_end) * 1000)::float8 AS current_period_end_ms,
      ob.stripe_price_id,
      COALESCE((SELECT u.scan_count FROM ${orgDailyScanUsage} u
        WHERE u.org_id = ${orgId} AND u.day = ${today}), 0)::int AS scans_today,
      (SELECT COALESCE(sum(u.scan_count), 0) FROM ${orgDailyScanUsage} u
        WHERE u.org_id = ${orgId} AND u.day >= ${firstDayOfMonth})::int AS scans_this_month,
      (SELECT count(*) FROM ${collections} c
        WHERE c.org_id = ${orgId} AND c.is_deleted = false)::int AS collection_count,
      (SELECT count(*) FROM ${storageLocations} s
        WHERE s.org_id = ${orgId} AND s.is_deleted = false)::int AS storage_location_count,
      (SELECT count(*) FROM ${ledRules}
        WHERE ${ledRules.orgId} = ${orgId} AND ${ledRules.isDeleted} = false AND ${ledRuleHasSoundSql})::int AS sound_rule_count,
      (SELECT count(*) FROM ${ledRules}
        WHERE ${ledRules.orgId} = ${orgId} AND ${ledRules.isDeleted} = false AND ${ledRuleHasLightsSql})::int AS led_rule_count,
      (SELECT count(*) FROM ${notificationRules} r
        WHERE r.org_id = ${orgId} AND r.is_deleted = false)::int AS notification_rule_count
    FROM (SELECT 1) AS billing_scope
    LEFT JOIN ${orgBilling} ob ON ob.org_id = ${orgId}
  `);
  const row = result.rows[0] as unknown as BillingOverviewRow;
  return {
    billing:
      row.plan == null
        ? null
        : {
            plan: row.plan,
            status: row.status,
            cancelAtPeriodEnd: row.cancel_at_period_end ?? false,
            currentPeriodEnd:
              row.current_period_end_ms == null ? null : new Date(Number(row.current_period_end_ms)),
            stripePriceId: row.stripe_price_id,
          },
    scansToday: Number(row.scans_today),
    scansThisMonth: Number(row.scans_this_month),
    collectionCount: Number(row.collection_count),
    storageLocationCount: Number(row.storage_location_count),
    soundRuleCount: Number(row.sound_rule_count),
    ledRuleCount: Number(row.led_rule_count),
    notificationRuleCount: Number(row.notification_rule_count),
  };
}
