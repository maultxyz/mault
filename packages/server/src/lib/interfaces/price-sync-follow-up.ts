import type { PriceSyncFollowUpStatus } from "@magic-vault/shared";
import type { db, Transaction } from "../../db";

export type PriceSyncFollowUpDatabase = typeof db;
export type PriceSyncFollowUpRunner = typeof db | Transaction;

export interface PriceSyncFollowUp {
  orgId: string;
  pricesSyncedAt: Date;
  attempts: number;
  repricedAt: Date | null;
  repricedCardCount: number;
  repricedValueChange: number;
}

export interface RepricedPage {
  changedCount: number;
  valueChange: number;
}

export interface PriceSyncFollowUpLoopOptions {
  database: PriceSyncFollowUpDatabase;
  serverUrl: string;
  retryAfterMs: number;
  whenReady: Promise<void>;
  runOrg: (followUp: PriceSyncFollowUp) => Promise<void>;
  reportError: (error: unknown, properties: Record<string, unknown>) => void;
}

export interface PriceSyncFollowUpLoop {
  start: () => void;
  whenIdle: () => Promise<void>;
}

export interface PricesSyncedServer {
  apiUrl: string | undefined;
  apiKey: string | undefined;
}

export interface PricesSyncedReport extends PricesSyncedServer {
  syncedAt: Date;
  retryDelaysMs?: readonly number[];
}

export interface PricesSyncedStatusWait extends PricesSyncedServer {
  pollMs?: number;
  maxWaitMs?: number;
}

export interface PricesSyncedOutcome {
  isFinished: boolean;
  status: PriceSyncFollowUpStatus | null;
}
