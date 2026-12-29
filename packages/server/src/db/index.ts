import { sql, type ExtractTablesWithRelations } from "drizzle-orm";
import { drizzle, NodePgSession, NodePgTransaction } from "drizzle-orm/node-postgres";
import { PgDialect } from "drizzle-orm/pg-core";
import { Pool, type PoolClient } from "pg";
import {
  DB_APP_BOOTSTRAP_POOL_MAX,
  DB_BACKGROUND_LOAD_QUERY_TIMEOUT_MS,
  DB_BACKGROUND_WORK_CONNECTION_TIMEOUT_MS,
  DB_BACKGROUND_WORK_POOL_MAX,
  DB_IDLE_IN_TRANSACTION_SESSION_TIMEOUT_MS,
  DB_IDLE_TIMEOUT_MS,
  DB_KEEPALIVE_INITIAL_DELAY_MS,
  DB_PUBLIC_READ_STATEMENT_TIMEOUT_MS,
  DB_SINGLE_STATEMENT_POOL_MAX,
  DB_STORED_SNAPSHOT_CONNECTION_TIMEOUT_MS,
  DB_STORED_SNAPSHOT_POOL_MAX,
  STORED_SNAPSHOT_TRANSACTION_SETTINGS,
  DB_TRANSACTION_STATEMENT_TIMEOUT_MS,
  ROLE_SWITCH_REFUSED_ERROR_CODES,
  ROW_LEVEL_SECURITY_OFF_VALUE,
} from "../lib/constants/database";
import * as schema from "./schema";
import { runAfterCommitCallbacks, trackAfterCommitCallbacks } from "./after-commit";
import { openSharedAuthTransaction, runWithSharedAuthTransaction } from "./shared-auth-transaction";
import { TransactionStartClient } from "./transaction-start";
import type { ConfiguredTransactionOptions } from "../lib/interfaces/transaction-start";
import { READ_ONLY_TRANSACTION_ERROR_CODE } from "../lib/constants/database";

function createPool(
  maxConnections: number,
  {
    connectionTimeoutMs = parseInt(process.env.DB_CONNECTION_TIMEOUT_MS ?? "10000"),
    queryTimeoutMs,
    allowExitOnIdle = false,
  }: { connectionTimeoutMs?: number; queryTimeoutMs?: number; allowExitOnIdle?: boolean } = {},
): Pool {
  const createdPool = new Pool({
    connectionString: process.env.DATABASE_URL!,
    ssl: process.env.DATABASE_SSL !== "false",
    max: maxConnections,
    idleTimeoutMillis: parseInt(process.env.DB_IDLE_TIMEOUT_MS ?? String(DB_IDLE_TIMEOUT_MS)),
    connectionTimeoutMillis: connectionTimeoutMs,
    query_timeout: queryTimeoutMs,
    allowExitOnIdle,
    keepAlive: true,
    keepAliveInitialDelayMillis: DB_KEEPALIVE_INITIAL_DELAY_MS,
  });
  createdPool.on("error", () => undefined);
  createdPool.on("connect", (client) => {
    client.on("error", (error) => console.error("[db] Lost a database connection:", error.message));
  });
  return createdPool;
}

export const pool = createPool(parseInt(process.env.DB_POOL_MAX ?? "10"));
export const db = drizzle(pool, { schema });

export const singleStatementPool = createPool(
  parseInt(process.env.DB_SINGLE_STATEMENT_POOL_MAX ?? String(DB_SINGLE_STATEMENT_POOL_MAX)),
);
export const singleStatementDb = drizzle(singleStatementPool, { schema });

export const appBootstrapPool = createPool(
  parseInt(process.env.DB_APP_BOOTSTRAP_POOL_MAX ?? String(DB_APP_BOOTSTRAP_POOL_MAX)),
);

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

export const backgroundWorkPool = createPool(
  parseInt(process.env.DB_BACKGROUND_WORK_POOL_MAX ?? String(DB_BACKGROUND_WORK_POOL_MAX)),
  {
    connectionTimeoutMs: parseInt(
      process.env.DB_BACKGROUND_WORK_CONNECTION_TIMEOUT_MS ?? String(DB_BACKGROUND_WORK_CONNECTION_TIMEOUT_MS),
    ),
    allowExitOnIdle: true,
  },
);
export const backgroundWorkDb = drizzle(backgroundWorkPool, { schema });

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

function transactionOnClient(client: TransactionStartClient): Transaction {
  const session = new NodePgSession<typeof schema, ExtractTablesWithRelations<typeof schema>>(
    client as unknown as PoolClient,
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

function asError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}

async function runConfiguredTransaction<T>(
  buildSetupSelect: (client: PoolClient) => string,
  callback: (tx: Transaction) => Promise<T>,
  transactionPool: Pool = pool,
  { isReadOnly = false }: ConfiguredTransactionOptions = {},
): Promise<T> {
  const client = await transactionPool.connect();
  const startClient = new TransactionStartClient(client, [
    isReadOnly ? "BEGIN READ ONLY" : "BEGIN",
    buildSetupSelect(client),
  ]);
  const tx = transactionOnClient(startClient);
  trackAfterCommitCallbacks(tx);
  let result: T;
  try {
    result = await callback(tx);
  } catch (error) {
    let brokenConnectionError: Error | undefined;
    if (startClient.hasStarted) {
      await client.query("ROLLBACK").catch((rollbackError: unknown) => {
        brokenConnectionError = asError(rollbackError);
      });
    }
    client.release(brokenConnectionError);
    throw error;
  }
  if (!startClient.hasStarted) {
    client.release();
    runAfterCommitCallbacks(tx);
    return result;
  }
  if (isReadOnly) {
    client.query("COMMIT").then(
      () => {
        client.release();
        runAfterCommitCallbacks(tx);
      },
      (commitError: unknown) => client.release(asError(commitError)),
    );
    return result;
  }
  try {
    await client.query("COMMIT");
  } catch (commitError) {
    client.release(asError(commitError));
    throw commitError;
  }
  client.release();
  runAfterCommitCallbacks(tx);
  return result;
}

export function authQuery<T>(
  jwtClaims: string,
  callback: (tx: Transaction) => Promise<T>,
  transactionSettings: Readonly<Record<string, string>> = {},
): Promise<T> {
  const sharedTransaction = openSharedAuthTransaction(jwtClaims);
  if (sharedTransaction) return callback(sharedTransaction);
  return authQueryOnPool(pool, jwtClaims, callback, transactionSettings);
}

export function sharedAuthQuery<T>(jwtClaims: string, callback: () => Promise<T>): Promise<T> {
  return authQueryOnPool(
    appBootstrapPool,
    jwtClaims,
    (tx) => runWithSharedAuthTransaction(tx, jwtClaims, callback),
    {},
  );
}

export async function authReadQuery<T>(
  jwtClaims: string,
  callback: (tx: Transaction) => Promise<T>,
): Promise<T> {
  const sharedTransaction = openSharedAuthTransaction(jwtClaims);
  if (sharedTransaction) return callback(sharedTransaction);
  try {
    return await authQueryOnPool(pool, jwtClaims, callback, {}, { isReadOnly: true });
  } catch (error) {
    if (errorCodeOf(error) !== READ_ONLY_TRANSACTION_ERROR_CODE) throw error;
    console.warn("[db] authReadQuery wrote to the database; rerunning it as authQuery", error);
    return authQuery(jwtClaims, callback);
  }
}

export function publicReadQuery<T>(callback: (tx: Transaction) => Promise<T>): Promise<T> {
  const settings = {
    ...defaultTransactionSettings,
    statement_timeout:
      process.env.DB_PUBLIC_READ_STATEMENT_TIMEOUT_MS ?? String(DB_PUBLIC_READ_STATEMENT_TIMEOUT_MS),
  };
  return runConfiguredTransaction(
    (client) => `SELECT ${setConfigCalls(client, settings).join(", ")}`,
    callback,
    pool,
    { isReadOnly: true },
  );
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
  options: ConfiguredTransactionOptions = {},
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
  }, callback, transactionPool, options);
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
