import { PGlite } from "@electric-sql/pglite";
import { generateDrizzleJson, generateMigration } from "drizzle-kit/api";
import { getTableName } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/pglite";
import type { Transaction } from "../../src/db";
import * as schema from "../../src/db/schema";

export async function createSchemaDatabase(tables: PgTable[]): Promise<{ client: PGlite; tx: Transaction }> {
  const client = new PGlite();
  const names = new Set(tables.map((table) => getTableName(table)));
  const statements = await generateMigration(generateDrizzleJson({}), generateDrizzleJson(schema));
  for (const statement of statements) {
    const createdTable = /^CREATE TABLE "([^"]+)"/.exec(statement)?.[1];
    const uniqueIndexTable = /^CREATE UNIQUE INDEX .* ON "([^"]+)"/.exec(statement)?.[1];
    const table = createdTable ?? uniqueIndexTable;
    if (table && names.has(table)) await client.exec(statement.replace(/\b(?:half)?vec(?:tor)?\(\d+\)/g, "text"));
  }
  return { client, tx: drizzle(client, { schema }) as unknown as Transaction };
}
