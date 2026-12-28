import type { SQL } from "drizzle-orm";
import type { db, Transaction } from "../../db";
import type { AUDIT_ACTOR_KINDS, AUDIT_ENTITY_TYPES } from "../constants/audit";

export type AuditEntityType = (typeof AUDIT_ENTITY_TYPES)[number];

export type AuditActorKind = (typeof AUDIT_ACTOR_KINDS)[number];

export type AuditRunner = Transaction | typeof db;

export interface AuditActor {
  orgId: string;
  actorKind: AuditActorKind;
  actorUserId: string | null;
  impersonatedByUserId: string | null;
  apiKeyGuid: string | null;
}

export interface AuditEntry {
  entityType: AuditEntityType;
  entityId: string | number;
  action: string;
  before?: unknown;
  after?: unknown;
  summary?: string | null;
  details?: unknown;
  occurredAt?: Date;
}

export interface AuditRecorder {
  actor: AuditActor;
  record: (entry: AuditEntry) => Promise<void>;
  recordMany: (entries: AuditEntry[]) => Promise<void>;
}

export interface AuditHistoryRow {
  guid: string;
  entityId: string;
  action: string;
  actorKind: string;
  actorUserId: string | null;
  before: unknown;
  after: unknown;
  summary: string | null;
  details: unknown;
  createdAt: Date;
}

export interface AuditHistoryQuery {
  orgId: string;
  entityType: AuditEntityType;
  entityId?: string | number;
  limit: number;
}

export interface CardAuditSnapshot {
  id: number;
  orgId: string;
  cardId: string;
  cardName: string | null;
  cardSet: string | null;
  cardCollectorNumber: string | null;
  condition: string;
  cardmarketCondition: string | null;
  isFoil: boolean;
  foilType: string | null;
  language: string | null;
  stamp: string | null;
  collectionId: number;
  locationId: number | null;
  binNumber: number | null;
  binEmptiedAt: Date | null;
  scannedAt: Date;
  scannedByUserId: string | null;
  scannedByDeviceId: number | null;
  isReviewed: boolean;
  acquisitionCost: number | null;
  acquisitionCurrency: string | null;
  readyToListAt: Date | null;
  marketplaceListings: Record<string, string>;
}

export type CardAuditScope = number[] | { where: SQL };

export interface CardAuditChain {
  snapshots: CardAuditSnapshot[] | null;
}

export type AuditedTransactionCallback<T> = (tx: Transaction, audit: AuditRecorder) => Promise<T>;
