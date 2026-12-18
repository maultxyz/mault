export interface PgProtocolConnection {
  stream: { cork?: () => void; uncork?: () => void };
  query(text: string): void;
  parse(message: { text: string; types: unknown[] }): void;
  bind(message: { values: unknown[] }): void;
  describe(message: { type: "P"; name: string }): void;
  execute(message: { portal: string; rows: number }): void;
}

export interface PgQueryInternals {
  text: string;
  rows?: number;
  requiresPreparation(): boolean;
  submit(connection: PgProtocolConnection): Error | null;
  handleRowDescription(message: unknown): void;
  handleDataRow(message: unknown): void;
  handleCommandComplete(message: unknown, connection: PgProtocolConnection): void;
}

export interface PgQueryConfigWithRows {
  text?: string;
  rows?: number;
  submit?: unknown;
}

export interface ConfiguredTransactionOptions {
  isReadOnly?: boolean;
}
