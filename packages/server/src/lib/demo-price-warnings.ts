import { eq, sql } from "drizzle-orm";
import type { Transaction } from "../db";
import { cardPriceWatches, orgSettings } from "../db/schema";
import {
  DEMO_ORG_PRICE_WARNING_CARD_PRICES,
  DEMO_ORG_PRICE_WARNING_CHANGES,
  DEMO_ORG_PRICE_WARNING_SETTINGS,
} from "./constants/demo-org";
import { loadOrgPricing } from "./price-source";
import { checkOrgPriceWatches } from "./price-warnings";

export async function createDemoPriceWarnings(tx: Transaction, orgId: string): Promise<number> {
  await tx
    .update(orgSettings)
    .set({
      sellConfig: sql`jsonb_set(COALESCE(${orgSettings.sellConfig}, '{}'::jsonb), '{priceWarnings}', ${JSON.stringify(DEMO_ORG_PRICE_WARNING_SETTINGS)}::jsonb)`,
    })
    .where(eq(orgSettings.orgId, orgId));
  await tx.delete(cardPriceWatches).where(eq(cardPriceWatches.orgId, orgId));

  const check = { orgId, settings: DEMO_ORG_PRICE_WARNING_SETTINGS, pricing: await loadOrgPricing(tx, orgId) };
  await checkOrgPriceWatches(tx, check);

  const changes = sql.join(
    DEMO_ORG_PRICE_WARNING_CHANGES.map((change, index) => sql`(${index + 1}::int, ${change}::numeric)`),
    sql`, `,
  );
  await tx.execute(sql`
    WITH one_copy_per_card AS (
      SELECT DISTINCT ON (cc.card_name) w.collection_card_id, w.current_price
      FROM card_price_watches w
      JOIN collection_cards cc ON cc.id = w.collection_card_id
      WHERE w.org_id = ${orgId}
        AND w.current_price BETWEEN ${DEMO_ORG_PRICE_WARNING_CARD_PRICES.min} AND ${DEMO_ORG_PRICE_WARNING_CARD_PRICES.max}
      ORDER BY cc.card_name, w.current_price DESC, w.collection_card_id
    ), ranked AS (
      SELECT collection_card_id,
        row_number() OVER (ORDER BY current_price DESC, collection_card_id)::int AS position
      FROM one_copy_per_card
    ), changes (position, change) AS (VALUES ${changes})
    UPDATE card_price_watches AS w
    SET reviewed_price = ROUND(w.current_price::numeric / (1 + changes.change), 2),
      reviewed_sell_price = ROUND(w.current_sell_price::numeric / (1 + changes.change), 2)
    FROM ranked
    JOIN changes USING (position)
    WHERE w.collection_card_id = ranked.collection_card_id
  `);
  return checkOrgPriceWatches(tx, check);
}
