import { createHash } from "node:crypto";
import { sql, type SQL } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import { orgObjectPrefix } from "../object-storage";
import type { SandboxCopyScope } from "../interfaces/sandbox-organizations";

const UUID_IN_TEXT = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;

export function sandboxGuid(sandboxOrgId: string, guid: string): string {
  const hash = createHash("md5").update(`${sandboxOrgId}:${guid}`).digest("hex");
  return [
    hash.slice(0, 8),
    hash.slice(8, 12),
    `4${hash.slice(13, 16)}`,
    `a${hash.slice(17, 20)}`,
    hash.slice(20),
  ].join("-");
}

export function sandboxGuidSql(sandboxOrgId: string, guid: SQL): SQL {
  return sql`overlay(overlay(md5(${sandboxOrgId}::text || ':' || (${guid})::text) placing '4' from 13 for 1) placing 'a' from 17 for 1)::uuid`;
}

export function sourceColumnSql(column: PgColumn): SQL {
  return sql`s.${sql.identifier(column.name)}`;
}

function copiedRowJoinSql(sandboxOrgId: string, table: PgTable): SQL {
  return sql`${table} o JOIN ${table} n ON n.guid = ${sandboxGuidSql(sandboxOrgId, sql`o.guid`)}`;
}

export function copiedRowIdSql(sandboxOrgId: string, table: PgTable, column: PgColumn): SQL {
  return sql`(SELECT n.id FROM ${copiedRowJoinSql(sandboxOrgId, table)} WHERE o.id = ${sourceColumnSql(column)})`;
}

export function copiedRowIdsSql(sandboxOrgId: string, table: PgTable, column: PgColumn): SQL {
  return sql`(
    SELECT COALESCE(array_agg(n.id ORDER BY listed.position), '{}')
    FROM unnest(${sourceColumnSql(column)}) WITH ORDINALITY AS listed(id, position)
    JOIN ${table} o ON o.id = listed.id
    JOIN ${table} n ON n.guid = ${sandboxGuidSql(sandboxOrgId, sql`o.guid`)}
  )`;
}

export function copiedRowIdKeysSql(sandboxOrgId: string, table: PgTable, column: PgColumn): SQL {
  return sql`(
    SELECT COALESCE(jsonb_object_agg(n.id::text, entry.value), '{}'::jsonb)
    FROM jsonb_each(${sourceColumnSql(column)}) AS entry
    JOIN ${table} o ON o.id::text = entry.key
    JOIN ${table} n ON n.guid = ${sandboxGuidSql(sandboxOrgId, sql`o.guid`)}
  )`;
}

export function copiedScanIdsSql(sandboxOrgId: string, column: PgColumn): SQL {
  const source = sourceColumnSql(column);
  return sql`CASE WHEN ${source} IS NULL THEN NULL ELSE ARRAY(
    SELECT ${sandboxGuidSql(sandboxOrgId, sql`listed.guid`)}::text
    FROM unnest(${source}) WITH ORDINALITY AS listed(guid, position)
    ORDER BY listed.position
  ) END`;
}

function copiedScanIdListJsonSql(sandboxOrgId: string, list: SQL): SQL {
  return sql`(
    SELECT COALESCE(jsonb_agg(${sandboxGuidSql(sandboxOrgId, sql`listed.guid`)} ORDER BY listed.position), '[]'::jsonb)
    FROM jsonb_array_elements_text(COALESCE(${list}, '[]'::jsonb)) WITH ORDINALITY AS listed(guid, position)
  )`;
}

export function copiedCardsJsonSql(sandboxOrgId: string, column: PgColumn): SQL {
  const source = sourceColumnSql(column);
  return sql`CASE WHEN jsonb_typeof(${source}) = 'array' THEN (
    SELECT COALESCE(jsonb_agg(
      CASE WHEN entry.value ->> 'scanId' IS NULL THEN entry.value
      ELSE jsonb_set(entry.value, '{scanId}', to_jsonb(${sandboxGuidSql(sandboxOrgId, sql`entry.value ->> 'scanId'`)})) END
      ORDER BY entry.position
    ), '[]'::jsonb)
    FROM jsonb_array_elements(${source}) WITH ORDINALITY AS entry(value, position)
  ) ELSE ${source} END`;
}

export function copiedOrderLinesSql(sandboxOrgId: string, column: PgColumn): SQL {
  return sql`(
    SELECT COALESCE(jsonb_agg(
      entry.value || jsonb_build_object(
        'allocations', ${copiedScanIdListJsonSql(sandboxOrgId, sql`entry.value -> 'allocations'`)},
        'picked', ${copiedScanIdListJsonSql(sandboxOrgId, sql`entry.value -> 'picked'`)}
      )
      ORDER BY entry.position
    ), '[]'::jsonb)
    FROM jsonb_array_elements(${sourceColumnSql(column)}) WITH ORDINALITY AS entry(value, position)
  )`;
}

export function sandboxObjectKey({ sourceOrgId, sandboxOrgId }: SandboxCopyScope, key: string): string {
  const sourcePrefix = orgObjectPrefix(sourceOrgId);
  const path = key.startsWith(sourcePrefix) ? key.slice(sourcePrefix.length) : `copied/${key}`;
  return `${orgObjectPrefix(sandboxOrgId)}${path.replace(UUID_IN_TEXT, (guid) => sandboxGuid(sandboxOrgId, guid))}`;
}

export function sandboxObjectKeySql(
  scope: SandboxCopyScope,
  keys: (string | null)[],
  column: PgColumn,
): SQL {
  const sandboxKeyByKey = Object.fromEntries(
    keys.flatMap((key) => (key ? [[key, sandboxObjectKey(scope, key)]] : [])),
  );
  return sql`(${JSON.stringify(sandboxKeyByKey)}::jsonb ->> ${sourceColumnSql(column)})`;
}
