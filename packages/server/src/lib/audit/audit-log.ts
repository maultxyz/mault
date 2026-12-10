import { and, desc, eq, type SQL } from "drizzle-orm";
import type { Transaction } from "../../db";
import { auditLog } from "../../db/schema";
import { AUDIT_ACTIONS_READ_BY_OTHER_FEATURES, AUDIT_LOG_INSERT_CHUNK_SIZE } from "../constants/audit";
import { dataSectionIsOn } from "../data-sections";
import type {
  AuditRunner,
  AuditActor,
  AuditEntry,
  AuditHistoryQuery,
  AuditHistoryRow,
  AuditRecorder,
} from "../interfaces/audit";

function toAuditRow(actor: AuditActor, entry: AuditEntry) {
  return {
    orgId: actor.orgId,
    entityType: entry.entityType,
    entityId: String(entry.entityId),
    action: entry.action,
    actorKind: actor.actorKind,
    actorUserId: actor.actorUserId,
    impersonatedByUserId: actor.impersonatedByUserId,
    apiKeyGuid: actor.apiKeyGuid,
    before: entry.before ?? null,
    after: entry.after ?? null,
    summary: entry.summary ?? null,
    details: entry.details ?? null,
    ...(entry.occurredAt ? { createdAt: entry.occurredAt } : {}),
  };
}

function entriesWorthKeeping(entries: AuditEntry[]): AuditEntry[] {
  if (dataSectionIsOn("changeHistory")) return entries;
  return entries.filter((entry) => AUDIT_ACTIONS_READ_BY_OTHER_FEATURES.includes(entry.action));
}

export function createAuditRecorder(tx: AuditRunner, actor: AuditActor): AuditRecorder {
  const recordMany = async (allEntries: AuditEntry[]) => {
    const entries = entriesWorthKeeping(allEntries);
    for (let start = 0; start < entries.length; start += AUDIT_LOG_INSERT_CHUNK_SIZE) {
      await tx
        .insert(auditLog)
        .values(
          entries
            .slice(start, start + AUDIT_LOG_INSERT_CHUNK_SIZE)
            .map((entry) => toAuditRow(actor, entry)),
        );
    }
  };
  return {
    actor,
    record: (entry) => recordMany([entry]),
    recordMany,
  };
}

export function automaticAuditRecorder(tx: AuditRunner, orgId: string): AuditRecorder {
  return createAuditRecorder(tx, {
    orgId,
    actorKind: "automatic",
    actorUserId: null,
    impersonatedByUserId: null,
    apiKeyGuid: null,
  });
}

export function userAuditRecorder(tx: AuditRunner, orgId: string, userId: string | null): AuditRecorder {
  return createAuditRecorder(tx, {
    orgId,
    actorKind: userId ? "user" : "automatic",
    actorUserId: userId,
    impersonatedByUserId: null,
    apiKeyGuid: null,
  });
}

export function apiKeyAuditRecorder(
  tx: AuditRunner,
  orgId: string,
  apiKeyGuid: string,
): AuditRecorder {
  return createAuditRecorder(tx, {
    orgId,
    actorKind: "apiKey",
    actorUserId: null,
    impersonatedByUserId: null,
    apiKeyGuid,
  });
}

const historyColumns = {
  guid: auditLog.guid,
  entityId: auditLog.entityId,
  action: auditLog.action,
  actorKind: auditLog.actorKind,
  actorUserId: auditLog.actorUserId,
  before: auditLog.before,
  after: auditLog.after,
  summary: auditLog.summary,
  details: auditLog.details,
  createdAt: auditLog.createdAt,
};

export function loadAuditHistory(
  tx: Transaction,
  { orgId, entityType, entityId, limit }: AuditHistoryQuery,
): Promise<AuditHistoryRow[]> {
  return tx
    .select(historyColumns)
    .from(auditLog)
    .where(
      and(
        eq(auditLog.orgId, orgId),
        eq(auditLog.entityType, entityType),
        entityId === undefined ? undefined : eq(auditLog.entityId, String(entityId)),
      ),
    )
    .orderBy(desc(auditLog.createdAt), desc(auditLog.id))
    .limit(limit);
}

export async function findAuditEntry(
  tx: Transaction,
  query: Omit<AuditHistoryQuery, "limit">,
  guid: string,
): Promise<AuditHistoryRow | null> {
  const [row] = await tx
    .select(historyColumns)
    .from(auditLog)
    .where(
      and(
        eq(auditLog.orgId, query.orgId),
        eq(auditLog.entityType, query.entityType),
        query.entityId === undefined ? undefined : eq(auditLog.entityId, String(query.entityId)),
        eq(auditLog.guid, guid),
      ),
    )
    .limit(1);
  return row ?? null;
}

export function organizationActivityWhere(orgId: string): SQL {
  return and(
    eq(auditLog.orgId, orgId),
    eq(auditLog.entityType, "organization"),
    eq(auditLog.entityId, orgId),
  )!;
}
