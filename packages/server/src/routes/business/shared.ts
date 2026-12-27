import {
  PRICE_SOURCE_FIELDS,
  type BusinessAccess,
  type OrgPricing,
} from "@magic-vault/shared";
import { sql } from "drizzle-orm";
import type { Context } from "hono";
import type { Transaction } from "../../db";
import { afterTransactionCommit } from "../../db/after-commit";
import { auditedQuery } from "../../lib/audit/audited-query";
import { withCardAudit } from "../../lib/audit/card-changes";
import type { AuditRecorder, CardAuditChain } from "../../lib/interfaces/audit";
import { loadBusinessAccess } from "../../lib/business-access";
import { collectionCards } from "../../db/schema";
import { COST_UPDATE_CHUNK_SIZE } from "../../lib/constants/business";
import type {
  AcquisitionCostUpdate,
  BusinessResult,
} from "../../lib/interfaces/business";
import type { AppEnv } from "../../middleware/auth";
import { databaseErrorResponse } from "../../lib/database-error-response";
import { priceUnpricedCardsSoon } from "../../lib/new-card-pricing";

export function notFound(message: string): BusinessResult {
  return { success: false, message };
}

export async function businessQuery(
  c: Context<AppEnv>,
  run: (
    tx: Transaction,
    access: BusinessAccess,
    audit: AuditRecorder,
  ) => Promise<BusinessResult>,
) {
  try {
    const result = await auditedQuery(c, async (tx, audit) =>
      run(tx, await loadBusinessAccess(tx, c.get("orgId"), c.get("orgRole"), c.get("userId")), audit),
    );
    return c.json(result);
  } catch (err) {
    return databaseErrorResponse(c, err);
  }
}

export async function readJson<T>(c: Context<AppEnv>): Promise<Partial<T>> {
  return c.req.json<Partial<T>>().catch(() => ({}));
}

export function pricingCurrency(pricing: OrgPricing): string {
  return PRICE_SOURCE_FIELDS[pricing.source].currency;
}

export function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim().slice(0, max);
  return text || null;
}

export function toMoney(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.round(value * 100) / 100
    : null;
}

export async function updateAcquisitionCosts(
  tx: Transaction,
  audit: AuditRecorder,
  input: AcquisitionCostUpdate,
  sameRowsAsPreviousWrite: CardAuditChain | null = null,
): Promise<void> {
  if (input.rows.length === 0) return;
  const scanIds = input.rows.map((row) => row.scanId);
  await withCardAudit(
    tx,
    audit,
    {
      where: sql`${collectionCards.orgId} = ${input.orgId} AND ${collectionCards.guid} IN (${sql.join(
        scanIds.map((scanId) => sql`${scanId}::uuid`),
        sql`, `,
      )})`,
    },
    () => writeAcquisitionCosts(tx, input),
    sameRowsAsPreviousWrite,
  );
  afterTransactionCommit(tx, () => priceUnpricedCardsSoon(input.orgId));
}

async function writeAcquisitionCosts(
  tx: Transaction,
  input: AcquisitionCostUpdate,
): Promise<void> {
  for (let i = 0; i < input.rows.length; i += COST_UPDATE_CHUNK_SIZE) {
    const values = sql.join(
      input.rows
        .slice(i, i + COST_UPDATE_CHUNK_SIZE)
        .map((row) => sql`(${row.scanId}::uuid, ${row.cost}::float8)`),
      sql`, `,
    );
    await tx.execute(sql`
      UPDATE ${collectionCards} AS cc
      SET acquisition_cost = v.cost,
        acquisition_currency = ${input.currency},
        acquired_at = ${input.acquiredAt}
      FROM (VALUES ${values}) AS v(guid, cost)
      WHERE cc.guid = v.guid AND cc.org_id = ${input.orgId}
    `);
  }
}
