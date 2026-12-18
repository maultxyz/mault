import { Query, type PoolClient, type QueryConfig, type QueryResult } from "pg";
import type {
  PgProtocolConnection,
  PgQueryConfigWithRows,
  PgQueryInternals,
} from "../lib/interfaces/transaction-start";

function sendStartStatementsAhead(connection: PgProtocolConnection, startStatements: string[]): void {
  for (const text of startStatements) {
    connection.parse({ text, types: [] });
    connection.bind({ values: [] });
    connection.describe({ type: "P", name: "" });
    connection.execute({ portal: "", rows: 0 });
  }
}

function queryAfterTransactionStart(
  startStatements: string[],
  config: QueryConfig,
  values: unknown[] | undefined,
  callback: (error: Error | undefined, result: QueryResult) => void,
): Query {
  const query = new Query(config, values, callback);
  const internals = query as unknown as PgQueryInternals;
  let remainingStartCommands = startStatements.length;
  const submit = internals.submit.bind(query);
  const handleRowDescription = internals.handleRowDescription.bind(query);
  const handleDataRow = internals.handleDataRow.bind(query);
  const handleCommandComplete = internals.handleCommandComplete.bind(query);
  internals.submit = (connection) => {
    if (!internals.requiresPreparation()) {
      connection.query([...startStatements, internals.text].join("; "));
      return null;
    }
    connection.stream.cork?.();
    try {
      sendStartStatementsAhead(connection, startStatements);
      return submit(connection);
    } finally {
      connection.stream.uncork?.();
    }
  };
  internals.handleRowDescription = (message) => {
    if (remainingStartCommands === 0) handleRowDescription(message);
  };
  internals.handleDataRow = (message) => {
    if (remainingStartCommands === 0) handleDataRow(message);
  };
  internals.handleCommandComplete = (message, connection) => {
    if (remainingStartCommands > 0) remainingStartCommands--;
    else handleCommandComplete(message, connection);
  };
  return query;
}

function canSendWithTransactionStart(config: unknown): config is QueryConfig {
  if (typeof config === "string") return true;
  if (!config || typeof config !== "object") return false;
  const { text, rows, submit } = config as PgQueryConfigWithRows;
  return typeof text === "string" && rows == null && submit == null;
}

export class TransactionStartClient {
  private pendingStartStatements: string[] | null;

  constructor(
    private readonly client: PoolClient,
    startStatements: string[],
  ) {
    this.pendingStartStatements = startStatements;
  }

  get hasStarted(): boolean {
    return this.pendingStartStatements === null;
  }

  query(config: unknown, values?: unknown[]): Promise<QueryResult> {
    const startStatements = this.pendingStartStatements;
    if (!startStatements) return this.client.query(config as QueryConfig, values);
    this.pendingStartStatements = null;
    if (!canSendWithTransactionStart(config)) {
      return this.client
        .query(startStatements.join("; "))
        .then(() => this.client.query(config as QueryConfig, values));
    }
    const queryConfig = typeof config === "string" ? { text: config } : config;
    return new Promise((resolve, reject) => {
      this.client.query(
        queryAfterTransactionStart(startStatements, queryConfig, values, (error, result) =>
          error ? reject(error) : resolve(result),
        ),
      );
    });
  }
}
