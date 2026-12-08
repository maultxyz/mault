import { sql, type ExtractTablesWithRelations } from "drizzle-orm";
import { drizzle, NodePgSession, NodePgTransaction } from "drizzle-orm/node-postgres";
import { PgDialect } from "drizzle-orm/pg-core";
import { Pool, type PoolClient } from "pg";
import {
  DB_BACKGROUND_LOAD_QUERY_TIMEOUT_MS,
  DB_IDLE_IN_TRANSACTION_SESSION_TIMEOUT_MS,
  DB_IDLE_TIMEOUT_MS,
  DB_KEEPALIVE_INITIAL_DELAY_MS,
  DB_STORED_SNAPSHOT_CONNECTION_TIMEOUT_MS,
  DB_STORED_SNAPSHOT_POOL_MAX,
  STORED_SNAPSHOT_TRANSACTION_SETTINGS,
  DB_TRANSACTION_STATEMENT_TIMEOUT_MS,
  ROLE_SWITCH_REFUSED_ERROR_CODES,
  ROW_LEVEL_SECURITY_OFF_VALUE,
} from "../lib/constants/database";
import * as schema from "./schema";

function createPool(
  maxConnections: number,
  {
    connectionTimeoutMs = parseInt(process.env.DB_CONNECTION_TIMEOUT_MS ?? "10000"),
    queryTimeoutMs,
  }: { connectionTimeoutMs?: number; queryTimeoutMs?: number } = {},
): Pool {
  return new Pool({
    connectionString: process.env.DATABASE_URL!,
    ssl: process.env.DATABASE_SSL !== "false",
    max: maxConnections,
    idleTimeoutMillis: parseInt(process.env.DB_IDLE_TIMEOUT_MS ?? String(DB_IDLE_TIMEOUT_MS)),
    connectionTimeoutMillis: connectionTimeoutMs,
    query_timeout: queryTimeoutMs,
    keepAlive: true,
    keepAliveInitialDelayMillis: DB_KEEPALIVE_INITIAL_DELAY_MS,
  });
}

export const pool = createPool(parseInt(process.env.DB_POOL_MAX ?? "10"));
export const db = drizzle(pool, { schema });

export const singleStatementPool = createPool(
  parseInt(process.env.DB_SINGLE_STATEMENT_POOL_MAX ?? "4"),
);
export const singleStatementDb = drizzle(singleStatementPool, { schema });

export const backgroundLoadPool = createPool(
  parseInt(process.env.DB_BACKGROUND_LOAD_POOL_MAX ?? "4"),
  {
    connectionTimeoutMs: parseInt(process.env.DB_BACKGROUND_LOAD_CONNECTION_TIMEOUT_MS ?? "120000"),
    queryTimeoutMs: parseInt(
      process.env.DB_BACKGROUND_LOAD_QUERY_TIMEOUT_MS ?? String(DB_BACKGROUND_LOAD_QUERY_TIMEOUT_MS),
    ),
  },
);
export const backgroundLoadDb = drizzle(backgroundLoadPool, { schema });

export const storedSnapshotPool = createPool(
  parseInt(process.env.DB_STORED_SNAPSHOT_POOL_MAX ?? String(DB_STORED_SNAPSHOT_POOL_MAX)),
  {
    connectionTimeoutMs: parseInt(
      process.env.DB_STORED_SNAPSHOT_CONNECTION_TIMEOUT_MS ?? String(DB_STORED_SNAPSHOT_CONNECTION_TIMEOUT_MS),
    ),
  },
);
export const storedSnapshotDb = drizzle(storedSnapshotPool, { schema });

export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export function orgIdOfJwtClaims(jwtClaims: string): string | null {
  const claims = JSON.parse(jwtClaims) as { org_id?: unknown };
  return typeof claims.org_id === "string" ? claims.org_id : null;
}

let hostedAuthenticatedRoleProbe: Promise<boolean> | null = null;

function errorCodeOf(error: unknown): string | null {
  for (let current = error; current instanceof Error; current = current.cause) {
    const code = (current as { code?: unknown }).code;
    if (typeof code === "string") return code;
  }
  return null;
}

function hostedDatabaseAllowsAuthenticatedRole(): Promise<boolean> {
  hostedAuthenticatedRoleProbe ??= db
    .transaction(async (tx) => {
      await tx.execute(sql`SELECT set_config('role', 'authenticated', true)`);
      return true;
    })
    .catch((error: unknown) => {
      const code = errorCodeOf(error);
      if (!code || !ROLE_SWITCH_REFUSED_ERROR_CODES.has(code)) {
        hostedAuthenticatedRoleProbe = null;
        throw error;
      }
      console.error(
        "[db] ROW-LEVEL SECURITY IS NOT ENFORCED: this database refuses SET ROLE authenticated. Grant the role to the app's database user, or set DB_ROW_LEVEL_SECURITY=off to silence this.",
        error,
      );
      return false;
    });
  return hostedAuthenticatedRoleProbe;
}

async function switchesToAuthenticatedRole(): Promise<boolean> {
  if (process.env.AUTH_PROVIDER === "local") return true;
  if (process.env.DB_ROW_LEVEL_SECURITY === ROW_LEVEL_SECURITY_OFF_VALUE) return false;
  return hostedDatabaseAllowsAuthenticatedRole();
}

const transactionDialect = new PgDialect();
const relationalSchema = {
  fullSchema: db._.fullSchema,
  schema: db._.schema as ExtractTablesWithRelations<typeof schema>,
  tableNamesMap: db._.tableNamesMap,
};

const defaultTransactionSettings: Readonly<Record<string, string>> = {
  statement_timeout: process.env.DB_TRANSACTION_STATEMENT_TIMEOUT_MS ?? String(DB_TRANSACTION_STATEMENT_TIMEOUT_MS),
  idle_in_transaction_session_timeout:
    process.env.DB_IDLE_IN_TRANSACTION_SESSION_TIMEOUT_MS ?? String(DB_IDLE_IN_TRANSACTION_SESSION_TIMEOUT_MS),
};

function transactionOnClient(client: PoolClient): Transaction {
  const session = new NodePgSession<typeof schema, ExtractTablesWithRelations<typeof schema>>(
    client,
    transactionDialect,
    relationalSchema,
  );
  return new NodePgTransaction<typeof schema, ExtractTablesWithRelations<typeof schema>>(
    transactionDialect,
    session,
    relationalSchema,
  );
}

function setConfigCalls(client: PoolClient, settings: Readonly<Record<string, string>>): string[] {
  return Object.entries(settings).map(
    ([name, value]) => `set_config(${client.escapeLiteral(name)}, ${client.escapeLiteral(value)}, true)`,
  );
}

async function runConfiguredTransaction<T>(
  buildSetupSelect: (client: PoolClient) => string,
  callback: (tx: Transaction) => Promise<T>,
  transactionPool: Pool = pool,
): Promise<T> {
  const client = await transactionPool.connect();
  let brokenConnectionError: Error | undefined;
  try {
    await client.query(`BEGIN; ${buildSetupSelect(client)}`);
    const result = await callback(transactionOnClient(client));
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch((rollbackError: unknown) => {
      brokenConnectionError =
        rollbackError instanceof Error ? rollbackError : new Error(String(rollbackError));
    });
    throw error;
  } finally {
    client.release(brokenConnectionError);
  }
}

export function authQuery<T>(
  jwtClaims: string,
  callback: (tx: Transaction) => Promise<T>,
  transactionSettings: Readonly<Record<string, string>> = {},
): Promise<T> {
  return authQueryOnPool(pool, jwtClaims, callback, transactionSettings);
}

export function storedSnapshotAuthQuery<T>(
  jwtClaims: string,
  callback: (tx: Transaction) => Promise<T>,
  transactionSettings: Readonly<Record<string, string>> = {},
): Promise<T> {
  return authQueryOnPool(storedSnapshotPool, jwtClaims, callback, {
    ...STORED_SNAPSHOT_TRANSACTION_SETTINGS,
    ...transactionSettings,
  });
}

async function authQueryOnPool<T>(
  transactionPool: Pool,
  jwtClaims: string,
  callback: (tx: Transaction) => Promise<T>,
  transactionSettings: Readonly<Record<string, string>>,
): Promise<T> {
  const isLocalAuth = process.env.AUTH_PROVIDER === "local";
  const switchesRole = await switchesToAuthenticatedRole();
  const settings = { ...defaultTransactionSettings, ...transactionSettings };
  return runConfiguredTransaction((client) => {
    const claimsAndSettings = [
      `set_config('request.jwt.claims', ${client.escapeLiteral(jwtClaims)}, true)`,
      ...(switchesRole ? ["set_config('role', 'authenticated', true)"] : []),
      ...setConfigCalls(client, settings),
    ];
    const userIdPreload = switchesRole && !isLocalAuth ? ["auth.user_id() IS NULL"] : [];
    return `SELECT ${[...userIdPreload, ...claimsAndSettings].join(", ")}`;
  }, callback, transactionPool);
}

export async function apiKeyQuery<T>(
  orgId: string,
  callback: (tx: Transaction) => Promise<T>,
): Promise<T> {
  return runConfiguredTransaction(
    (client) =>
      `SELECT ${[
        `set_config('request.jwt.claims', ${client.escapeLiteral(JSON.stringify({ org_id: orgId }))}, true)`,
        "set_config('role', 'api_service', true)",
        ...setConfigCalls(client, defaultTransactionSettings),
      ].join(", ")}`,
    callback,
  );
}
