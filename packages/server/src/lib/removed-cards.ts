import { getTableColumns, sql, type SQL } from "drizzle-orm";
import type { Transaction } from "../db";
import { collectionCards } from "../db/schema";
import { REMOVED_CARD_AUDIT_ACTIONS } from "./constants/audit";
import {
  REMOVED_CARD_COLUMNS_NOT_KEPT,
  REMOVED_CARD_COLUMNS_SET_ON_RESTORE,
} from "./constants/removed-cards";
import type { AuditRecorder } from "./interfaces/audit";
import type {
  RemovedCardOwner,
  RemovedCardSnapshotAction,
  RemovedCardSource,
  RestoredCard,
  RestoreRemovedCardsResult,
} from "./interfaces/removed-cards";
import { afterTransactionCommit } from "../db/after-commit";
import { emitCollectionCardsChanged, emitToOrg } from "./session-stream";
import { textArraySql } from "./sql-arrays";

const RESTORABLE_COLUMNS = Object.values(getTableColumns(collectionCards))
  .filter((column) => !column.generated)
  .map((column) => column.name);

const GENERATED_COLUMNS = Object.values(getTableColumns(collectionCards))
  .filter((column) => column.generated)
  .map((column) => column.name);

const COLUMNS_LEFT_OUT_OF_SNAPSHOT = [...GENERATED_COLUMNS, ...REMOVED_CARD_COLUMNS_NOT_KEPT];

async function recordCardSnapshots(
  tx: Transaction,
  audit: AuditRecorder,
  source: RemovedCardSource,
  action: RemovedCardSnapshotAction,
  cardFilter: SQL,
): Promise<void> {
  const { actor } = audit;
  await tx.execute(sql`
    INSERT INTO audit_log (
      org_id, entity_type, entity_id, action, actor_kind, actor_user_id,
      impersonated_by_user_id, api_key_guid, before
    )
    SELECT cc.org_id, ${source.entityType}, (${source.entityId})::text, ${action},
      ${actor.actorKind}, ${actor.actorUserId}, ${actor.impersonatedByUserId}, ${actor.apiKeyGuid},
      to_jsonb(cc) - ${textArraySql(COLUMNS_LEFT_OUT_OF_SNAPSHOT)}
    FROM collection_cards cc
    WHERE cc.org_id = ${actor.orgId} AND ${cardFilter}
  `);
}

export function keepRemovedCards(
  tx: Transaction,
  audit: AuditRecorder,
  source: RemovedCardSource,
  cardFilter: SQL,
): Promise<void> {
  return recordCardSnapshots(tx, audit, source, REMOVED_CARD_AUDIT_ACTIONS.removed, cardFilter);
}

export function keepCardsLeavingIntakes(
  tx: Transaction,
  audit: AuditRecorder,
  cardFilter: SQL,
): Promise<void> {
  return recordCardSnapshots(
    tx,
    audit,
    { entityType: "intakeLot", entityId: sql`cc.intake_lot_id` },
    REMOVED_CARD_AUDIT_ACTIONS.leftIntake,
    sql`${cardFilter} AND EXISTS (
      SELECT 1 FROM intake_lots il
      WHERE il.id = cc.intake_lot_id AND il.org_id = cc.org_id AND il.status = 'accepted'
    )`,
  );
}

function keptSinceLastRestoreSql(orgId: string, owner: RemovedCardOwner, action: string): SQL {
  return sql`
    SELECT kept.id, kept.entity_id, kept.before, kept.after
    FROM audit_log kept
    WHERE kept.org_id = ${orgId}
      AND kept.entity_type = ${owner.entityType}
      AND kept.entity_id = ANY(${textArraySql(owner.entityIds.map(String))})
      AND kept.action = ${action}
      AND NOT EXISTS (
        SELECT 1 FROM audit_log restored
        WHERE restored.org_id = kept.org_id
          AND restored.entity_type = kept.entity_type
          AND restored.entity_id = kept.entity_id
          AND restored.action = ${REMOVED_CARD_AUDIT_ACTIONS.restored}
          AND restored.id > kept.id
      )
  `;
}

export async function countKeptRemovedCards(
  tx: Transaction,
  orgId: string,
  owner: RemovedCardOwner,
): Promise<Map<number, number>> {
  if (owner.entityIds.length === 0) return new Map();
  const result = await tx.execute(sql`
    SELECT kept.entity_id::int AS entity_id, count(*)::int AS card_count
    FROM (${keptSinceLastRestoreSql(orgId, owner, REMOVED_CARD_AUDIT_ACTIONS.removed)}) kept
    GROUP BY kept.entity_id
  `);
  return new Map(
    (result.rows as { entity_id: number; card_count: number }[]).map((row) => [
      Number(row.entity_id),
      Number(row.card_count),
    ]),
  );
}

export async function rememberDetachedCards(
  audit: AuditRecorder,
  owner: { entityType: RemovedCardOwner["entityType"]; entityId: number },
  collectionCardIds: number[],
): Promise<void> {
  if (collectionCardIds.length === 0) return;
  await audit.record({
    ...owner,
    action: REMOVED_CARD_AUDIT_ACTIONS.detached,
    after: { collectionCardIds },
  });
}

export async function loadDetachedCardIds(
  tx: Transaction,
  orgId: string,
  owner: RemovedCardOwner,
): Promise<number[]> {
  const result = await tx.execute(sql`
    SELECT DISTINCT card_id::int AS card_id
    FROM (${keptSinceLastRestoreSql(orgId, owner, REMOVED_CARD_AUDIT_ACTIONS.detached)}) kept
    CROSS JOIN LATERAL jsonb_array_elements_text(kept.after -> 'collectionCardIds') AS card_id
  `);
  return (result.rows as { card_id: number }[]).map((row) => Number(row.card_id));
}

export async function markRemovedCardsRestored(
  audit: AuditRecorder,
  owner: RemovedCardOwner,
): Promise<void> {
  await audit.recordMany(
    owner.entityIds.map((entityId) => ({
      entityType: owner.entityType,
      entityId,
      action: REMOVED_CARD_AUDIT_ACTIONS.restored,
    })),
  );
}

async function columnsInEverySnapshot(
  tx: Transaction,
  orgId: string,
  owner: RemovedCardOwner,
): Promise<string[]> {
  const result = await tx.execute(sql`
    WITH kept AS (${keptSinceLastRestoreSql(orgId, owner, REMOVED_CARD_AUDIT_ACTIONS.removed)})
    SELECT column_name
    FROM kept CROSS JOIN LATERAL jsonb_object_keys(kept.before) AS column_name
    GROUP BY column_name
    HAVING count(*) = (SELECT count(*) FROM kept)
  `);
  const names = new Set((result.rows as { column_name: string }[]).map((row) => row.column_name));
  return RESTORABLE_COLUMNS.filter(
    (name) =>
      names.has(name) &&
      !(REMOVED_CARD_COLUMNS_SET_ON_RESTORE as readonly string[]).includes(name),
  );
}

export async function restoreRemovedCards(
  tx: Transaction,
  audit: AuditRecorder,
  owner: RemovedCardOwner,
): Promise<RestoreRemovedCardsResult> {
  const { orgId } = audit.actor;
  const counts = await countKeptRemovedCards(tx, orgId, owner);
  if (counts.size === 0) return { status: "restored", cards: [] };
  const kept = keptSinceLastRestoreSql(orgId, owner, REMOVED_CARD_AUDIT_ACTIONS.removed);
  const orphaned = await tx.execute(sql`
    SELECT 1 FROM (${kept}) kept
    WHERE NOT EXISTS (
      SELECT 1 FROM collections col
      WHERE col.id = (kept.before ->> 'collection_id')::int
        AND col.org_id = ${orgId}
        AND col.is_deleted = false
    )
    LIMIT 1
  `);
  if (orphaned.rows.length > 0) return { status: "collection-gone" };
  const columns = await columnsInEverySnapshot(tx, orgId, owner);
  const columnList = sql.join(columns.map((name) => sql.identifier(name)), sql`, `);
  const cardColumnList = sql.join(
    columns.map((name) => sql`card.${sql.identifier(name)}`),
    sql`, `,
  );
  const result = await tx.execute(sql`
    WITH latest AS (
      SELECT DISTINCT ON (kept.before ->> 'id') kept.before
      FROM (${kept}) kept
      ORDER BY kept.before ->> 'id', kept.id DESC
    ),
    slot_choices AS (
      SELECT card.*,
        slot.location_id AS slot_location_id,
        slot.used_slots,
        coalesce(slot.old_slot_is_free AND row_number() OVER (
          PARTITION BY slot.location_id, card.location_position ORDER BY card.id
        ) = 1, false) AS keeps_old_slot
      FROM latest
      CROSS JOIN LATERAL jsonb_populate_record(NULL::collection_cards, latest.before) AS card
      LEFT JOIN LATERAL (
        SELECT sl.id AS location_id,
          NOT EXISTS (
            SELECT 1 FROM collection_cards occupant
            WHERE occupant.location_id = sl.id AND occupant.location_position = card.location_position
          ) AS old_slot_is_free,
          (
            SELECT coalesce(max(occupant.location_position), 0)
            FROM collection_cards occupant
            WHERE occupant.location_id = sl.id
          ) AS used_slots
        FROM storage_locations sl
        WHERE sl.id = card.location_id
          AND sl.org_id = ${orgId}
          AND sl.is_deleted = false
      ) slot ON true
    ),
    slotted AS (
      SELECT choice.*,
        CASE
          WHEN choice.slot_location_id IS NULL THEN NULL
          WHEN choice.keeps_old_slot THEN choice.location_position
          ELSE greatest(
            choice.used_slots,
            coalesce(max(choice.location_position) FILTER (WHERE choice.keeps_old_slot) OVER (
              PARTITION BY choice.slot_location_id
            ), 0)
          ) + row_number() OVER (
            PARTITION BY choice.slot_location_id, choice.keeps_old_slot
            ORDER BY choice.location_position, choice.id
          )
        END AS slot_position
      FROM slot_choices choice
    ),
    restored AS (
      INSERT INTO collection_cards (
        ${columnList}, location_id, location_position, bin_emptied_at, scanned_by_device_id,
        intake_lot_id, ready_to_list_at, updated_at
      )
      SELECT ${cardColumnList},
        card.slot_location_id,
        card.slot_position,
        CASE
          WHEN card.location_id IS NOT NULL AND card.slot_location_id IS NULL THEN coalesce(card.bin_emptied_at, now())
          ELSE card.bin_emptied_at
        END,
        (SELECT d.id FROM devices d WHERE d.id = card.scanned_by_device_id),
        (SELECT il.id FROM intake_lots il WHERE il.id = card.intake_lot_id),
        CASE WHEN card.marketplace_listings = '{}'::jsonb THEN card.ready_to_list_at END,
        now()
      FROM slotted card
      ON CONFLICT DO NOTHING
      RETURNING id, guid, collection_id
    )
    SELECT restored.id AS row_id, restored.guid::text AS scan_id, col.guid::text AS collection_guid
    FROM restored JOIN collections col ON col.id = restored.collection_id
  `);
  await markRemovedCardsRestored(audit, owner);
  return {
    status: "restored",
    cards: (
      result.rows as { row_id: number; scan_id: string; collection_guid: string }[]
    ).map(
      (row): RestoredCard => ({
        rowId: Number(row.row_id),
        scanId: row.scan_id,
        collectionGuid: row.collection_guid,
      }),
    ),
  };
}

export function announceRestoredCards(tx: Transaction, orgId: string, cards: RestoredCard[]): void {
  if (cards.length === 0) return;
  const collectionGuids = [...new Set(cards.map((card) => card.collectionGuid))];
  afterTransactionCommit(tx, () => {
    for (const guid of collectionGuids) {
      emitCollectionCardsChanged(orgId, guid);
      emitToOrg(orgId, "collections_changed", { guid });
    }
  });
}
