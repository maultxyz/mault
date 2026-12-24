import {
  csvExportTemplateFields,
  customExportTemplateGuid,
  type CsvExportTemplate,
  type CsvExportTemplateColumn,
  type CsvExportTemplateInput,
  type FieldMeta,
  type MarketplaceKey,
} from "@magic-vault/shared";
import { and, asc, eq } from "drizzle-orm";
import type { Transaction } from "../db";
import { csvExportTemplates, games } from "../db/schema";
import { isFeatureEnabled } from "./feature-flags";

export function isCsvExportTemplatesEnabledFor(orgId: string, isStaff: boolean): boolean {
  return isFeatureEnabled("customCsvExports", { orgId, isStaff });
}

export function isExportMarketplaceEnabledFor(orgId: string, isStaff: boolean): boolean {
  const audience = { orgId, isStaff };
  return isFeatureEnabled("marketplaceListings", audience) && isFeatureEnabled("exportListingChoice", audience);
}

export function withoutTemplateMarketplace<T extends { marketplace?: MarketplaceKey | null }>(
  template: T,
): Omit<T, "marketplace"> {
  const { marketplace: _marketplace, ...rest } = template;
  return rest;
}

export const liveCsvExportTemplateOf = (orgId: string, guid: string) =>
  and(
    eq(csvExportTemplates.guid, guid),
    eq(csvExportTemplates.orgId, orgId),
    eq(csvExportTemplates.isDeleted, false),
  );

export const orgLiveCsvExportTemplates = (orgId: string) =>
  and(eq(csvExportTemplates.orgId, orgId), eq(csvExportTemplates.isDeleted, false));

function templateSelection() {
  return {
    guid: csvExportTemplates.guid,
    name: csvExportTemplates.name,
    marketplace: csvExportTemplates.marketplace,
    columns: csvExportTemplates.columns,
    gameGuid: games.guid,
    gameKey: games.key,
    gameName: games.name,
  };
}

function toTemplate(row: {
  guid: string;
  name: string;
  marketplace: MarketplaceKey | null;
  columns: unknown;
  gameGuid: string | null;
  gameKey: string;
  gameName: string;
}): CsvExportTemplate {
  return {
    guid: row.guid,
    name: row.name,
    gameGuid: row.gameGuid ?? "",
    gameKey: row.gameKey,
    gameName: row.gameName,
    marketplace: row.marketplace,
    columns: row.columns as CsvExportTemplateColumn[],
  };
}

export async function loadCsvExportTemplates(
  tx: Transaction,
  orgId: string,
): Promise<CsvExportTemplate[]> {
  const rows = await tx
    .select(templateSelection())
    .from(csvExportTemplates)
    .innerJoin(games, eq(games.id, csvExportTemplates.gameId))
    .where(and(orgLiveCsvExportTemplates(orgId), eq(games.isDeleted, false)))
    .orderBy(asc(games.name), asc(csvExportTemplates.name), asc(csvExportTemplates.id));
  return rows.map(toTemplate);
}

export async function loadCsvExportTemplateForFormat(
  tx: Transaction,
  orgId: string,
  format: string,
): Promise<CsvExportTemplate | null> {
  const guid = customExportTemplateGuid(format);
  if (!guid) return null;
  const [row] = await tx
    .select(templateSelection())
    .from(csvExportTemplates)
    .innerJoin(games, eq(games.id, csvExportTemplates.gameId))
    .where(liveCsvExportTemplateOf(orgId, guid))
    .limit(1);
  return row ? toTemplate(row) : null;
}

export async function findCsvExportTemplateGame(
  tx: Transaction,
  gameGuid: string,
): Promise<{ id: number; fieldDefinitions: FieldMeta[] } | null> {
  const [game] = await tx
    .select({ id: games.id, fieldDefinitions: games.fieldDefinitions })
    .from(games)
    .where(and(eq(games.guid, gameGuid), eq(games.isDeleted, false)))
    .limit(1);
  return game ? { id: game.id, fieldDefinitions: (game.fieldDefinitions as FieldMeta[] | null) ?? [] } : null;
}

export function hasOnlyTemplateFields(
  columns: CsvExportTemplateColumn[],
  fieldDefinitions: FieldMeta[],
): boolean {
  const allowedFields = new Set(csvExportTemplateFields(fieldDefinitions).map((field) => field.field));
  return columns.every((column) => column.source === "copy" || allowedFields.has(column.key));
}

export function toCsvExportTemplateValues(input: CsvExportTemplateInput, gameId: number) {
  return {
    name: input.name,
    gameId,
    ...(input.marketplace !== undefined ? { marketplace: input.marketplace } : {}),
    columns: input.columns.map((column) => ({
      source: column.source,
      key: column.key,
      header: column.header?.trim() || null,
    })),
  };
}
