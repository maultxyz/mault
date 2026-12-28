import { MARKETPLACE_KEYS } from "@magic-vault/shared";
import { sql } from "drizzle-orm";
import { marketplaceListedAtSql } from "../marketplace-listings";

export const LAST_LISTED_AT_SQL = sql`GREATEST(${sql.join(
  MARKETPLACE_KEYS.map((marketplace) => marketplaceListedAtSql(sql`cc.marketplace_listings`, marketplace)),
  sql`, `,
)})`;
