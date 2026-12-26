import { sql, type SQL } from "drizzle-orm";

export function refusedProductIdsOf(raw: unknown): number[] {
  const ids = (raw as { tcgtrackingRefusedProductIds?: unknown } | null)
    ?.tcgtrackingRefusedProductIds;
  return Array.isArray(ids)
    ? ids.filter((id): id is number => typeof id === "number")
    : [];
}

export function isRefusedProductId(raw: unknown, productId: unknown): boolean {
  const id = Number(productId);
  return Number.isInteger(id) && refusedProductIdsOf(raw).includes(id);
}

export function unrefusedProductIdSql(productId: SQL): SQL {
  return sql`CASE WHEN EXISTS (
    SELECT 1 FROM jsonb_array_elements_text(
      CASE WHEN jsonb_typeof(data->'tcgtrackingRefusedProductIds') = 'array'
        THEN data->'tcgtrackingRefusedProductIds' ELSE '[]'::jsonb END
    ) AS refused(product_id)
    WHERE refused.product_id = (${productId})::text
  ) THEN NULL ELSE ${productId} END`;
}
