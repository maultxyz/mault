import type { MarketplaceKey, OrderLineInput } from "@magic-vault/shared";
import { sql } from "drizzle-orm";
import type { Transaction } from "../../db";
import { textArraySql } from "../sql-arrays";

export async function importedMarketplaceOrderRefs(
  tx: Transaction,
  orgId: string,
  marketplace: MarketplaceKey,
  lines: OrderLineInput[],
): Promise<Set<string>> {
  const orderRefs = [...new Set(lines.flatMap((line) => (line.orderRef ? [line.orderRef] : [])))];
  if (orderRefs.length === 0) return new Set();
  const result = await tx.execute(sql`
    SELECT DISTINCT order_line ->> 'orderRef' AS order_ref
    FROM fulfilment_orders fo
    CROSS JOIN LATERAL jsonb_array_elements(fo.lines) AS order_line
    WHERE fo.org_id = ${orgId}
      AND fo.is_deleted = false
      AND (fo.sales_channel = ${marketplace} OR fo.source = ${marketplace})
      AND order_line ->> 'orderRef' = ANY(${textArraySql(orderRefs)})
  `);
  return new Set((result.rows as { order_ref: string }[]).map((row) => row.order_ref));
}
