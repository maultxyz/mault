import { sql } from "drizzle-orm";
import { db } from "../db";
import { ADAPTERS_BY_GAME_KEY } from "./card-search/resolve";
import { textArraySql } from "./sql-arrays";

function gameKeysByTcgplayerCategory(): Map<number, string> {
  const gameKeys = new Map<number, string>();
  for (const [gameKey, adapter] of Object.entries(ADAPTERS_BY_GAME_KEY)) {
    const categoryId = adapter.tcgplayer?.categoryId;
    if (categoryId != null && !gameKeys.has(categoryId)) gameKeys.set(categoryId, gameKey);
  }
  return gameKeys;
}

export async function loadOrderSortSetGameKeys(setNames: string[]): Promise<Map<string, string>> {
  const uniqueSetNames = [...new Set(setNames.filter(Boolean))];
  if (uniqueSetNames.length === 0) return new Map();
  const result = await db.execute(sql`
    SELECT DISTINCT group_name, category_id
    FROM tcgplayer_products
    WHERE group_name = ANY(${textArraySql(uniqueSetNames)})
  `);
  const gameKeyOfCategory = gameKeysByTcgplayerCategory();
  const gameKeys = new Map<string, string>();
  for (const row of result.rows as { group_name: string; category_id: number }[]) {
    const gameKey = gameKeyOfCategory.get(Number(row.category_id));
    if (gameKey && !gameKeys.has(row.group_name)) gameKeys.set(row.group_name, gameKey);
  }
  return gameKeys;
}
