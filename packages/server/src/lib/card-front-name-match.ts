import { sql, type SQL } from "drizzle-orm";

export function cardFrontNameMatchesSql(requestedLowercaseName: SQL): SQL {
  return sql`lower(split_part(cc.card_name, ' // ', 1)) = split_part(${requestedLowercaseName}, ' // ', 1)`;
}
