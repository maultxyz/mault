export interface AppBootstrap {
  orgId: string;
  responses: Record<string, unknown>;
}

export interface AppBootstrapReaderOptions {
  loadBootstrap: () => Promise<AppBootstrap | null>;
  now?: () => number;
}
