import { sql } from "drizzle-orm";
import type { db, Transaction } from "../db";
import type { HeldPrice } from "./interfaces/reprice";
import { integerArraySql } from "./sql-arrays";

export async function replaceHeldPrices(
  runner: Transaction | typeof db,
  orgId: string,
  repricedCardIds: number[],
  heldPrices: HeldPrice[],
  currency: string,
  heldAt: Date,
): Promise<void> {
  const heldIds = new Set(heldPrices.map((held) => held.id));
  const releasedIds = repricedCardIds.filter((id) => !heldIds.has(id));
  if (releasedIds.length > 0) {
    await runner.execute(sql`
      DELETE FROM held_card_prices
      WHERE org_id = ${orgId} AND collection_card_id = ANY(${integerArraySql(releasedIds)})
    `);
  }
  if (heldPrices.length === 0) return;
  const values = sql.join(
    heldPrices.map(
      (held) =>
        sql`(${held.id}::int, ${orgId}::text, ${currency}::text, ${held.previousPrice}::float8, ${held.nextPrice}::float8, ${held.ruleId}::text, ${held.limit}::text, ${heldAt.toISOString()}::timestamp)`,
    ),
    sql`, `,
  );
  await runner.execute(sql`
    INSERT INTO held_card_prices (
      collection_card_id, org_id, currency, previous_price, next_price, rule_id, rule_limit, held_at
    )
    VALUES ${values}
    ON CONFLICT (collection_card_id) DO UPDATE SET
      org_id = excluded.org_id,
      currency = excluded.currency,
      previous_price = excluded.previous_price,
      next_price = excluded.next_price,
      rule_id = excluded.rule_id,
      rule_limit = excluded.rule_limit,
      held_at = excluded.held_at
  `);
}
