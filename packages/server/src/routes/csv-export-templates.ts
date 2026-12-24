import {
  csvExportTemplateInputSchema,
  type CsvExportTemplate,
  type CsvExportTemplateInput,
} from "@magic-vault/shared";
import { eq, sql } from "drizzle-orm";
import { Hono, type Context } from "hono";
import { authQuery, type Transaction } from "../db";
import { csvExportTemplates } from "../db/schema";
import { auditedQuery } from "../lib/audit/audited-query";
import { CONFIG_AUDIT_ACTIONS } from "../lib/constants/audit";
import {
  CSV_EXPORT_TEMPLATE_GAME_NOT_FOUND_MESSAGE,
  CSV_EXPORT_TEMPLATE_INVALID_MESSAGE,
  CSV_EXPORT_TEMPLATE_NOT_FOUND_MESSAGE,
  CSV_EXPORT_TEMPLATE_UNKNOWN_FIELD_MESSAGE,
  CSV_EXPORT_TEMPLATES_PLAN_LOCKED_MESSAGE,
  CSV_EXPORT_TEMPLATES_UNAVAILABLE_MESSAGE,
} from "../lib/constants/csv-export-templates";
import {
  CSV_EXPORT_TEMPLATE_CREATIONS_PER_HOUR,
  CSV_EXPORT_TEMPLATES_PER_ORG_LIMIT,
  HOURLY_CREATION_WINDOW,
} from "../lib/constants/org-creation-limits";
import {
  findCsvExportTemplateGame,
  hasOnlyTemplateFields,
  isCsvExportTemplatesEnabledFor,
  isExportMarketplaceEnabledFor,
  liveCsvExportTemplateOf,
  loadCsvExportTemplates,
  toCsvExportTemplateValues,
  withoutTemplateMarketplace,
} from "../lib/csv-export-templates";
import { UUID_PATTERN } from "../lib/constants/validation";
import { orgCreationLimitMessage } from "../lib/org-creation-limits";
import { orgHasFeature } from "../lib/plan-config";
import { isPlatformStaff, requireAuth, requireOrg, type AppEnv } from "../middleware/auth";

const UNAVAILABLE = { success: false as const, message: CSV_EXPORT_TEMPLATES_UNAVAILABLE_MESSAGE };
const INVALID = { success: false as const, message: CSV_EXPORT_TEMPLATE_INVALID_MESSAGE };

async function isEnabledFor(c: Context<AppEnv>) {
  return isCsvExportTemplatesEnabledFor(c.get("orgId"), await isPlatformStaff(c.get("userId")));
}

async function isMarketplaceEnabledFor(c: Context<AppEnv>) {
  return isExportMarketplaceEnabledFor(c.get("orgId"), await isPlatformStaff(c.get("userId")));
}

async function loadVisibleTemplates(
  tx: Transaction,
  orgId: string,
  isMarketplaceEnabled: boolean,
): Promise<CsvExportTemplate[]> {
  const templates = await loadCsvExportTemplates(tx, orgId);
  return isMarketplaceEnabled ? templates : templates.map(withoutTemplateMarketplace);
}

async function allowedTemplateInput(
  tx: Transaction,
  orgId: string,
  isMarketplaceEnabled: boolean,
  input: CsvExportTemplateInput,
): Promise<CsvExportTemplateInput> {
  const canChooseMarketplace = isMarketplaceEnabled && (await orgHasFeature(tx, orgId, "businessTools"));
  return canChooseMarketplace ? input : withoutTemplateMarketplace(input);
}

export const csvExportTemplatesRouter = new Hono<AppEnv>()
  .use("*", requireAuth, requireOrg)
  .get("/", async (c) => {
    if (!(await isEnabledFor(c))) return c.json({ success: true, data: [] });
    const isMarketplaceEnabled = await isMarketplaceEnabledFor(c);
    const data = await authQuery(c.get("jwtClaims"), (tx) =>
      loadVisibleTemplates(tx, c.get("orgId"), isMarketplaceEnabled),
    );
    return c.json({ success: true, data });
  })
  .post("/", async (c) => {
    if (!(await isEnabledFor(c))) return c.json(UNAVAILABLE, 404);
    const input = csvExportTemplateInputSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json(INVALID, 400);
    const orgId = c.get("orgId");
    const isMarketplaceEnabled = await isMarketplaceEnabledFor(c);
    const result = await auditedQuery(c, async (tx, audit) => {
      if (!(await orgHasFeature(tx, orgId, "customCsvExports")))
        return { success: false as const, message: CSV_EXPORT_TEMPLATES_PLAN_LOCKED_MESSAGE, isPlanLocked: true };
      const game = await findCsvExportTemplateGame(tx, input.data.gameGuid);
      if (!game) return { success: false as const, message: CSV_EXPORT_TEMPLATE_GAME_NOT_FOUND_MESSAGE };
      if (!hasOnlyTemplateFields(input.data.columns, game.fieldDefinitions))
        return { success: false as const, message: CSV_EXPORT_TEMPLATE_UNKNOWN_FIELD_MESSAGE };
      const creationLimitMessage = await orgCreationLimitMessage(tx, {
        table: csvExportTemplates,
        orgIdColumn: csvExportTemplates.orgId,
        createdAtColumn: csvExportTemplates.createdAt,
        liveRowCondition: sql`${csvExportTemplates.isDeleted} = false`,
        lockName: "csv-export-templates",
        orgId,
        maxLiveRows: CSV_EXPORT_TEMPLATES_PER_ORG_LIMIT,
        maxRowsCreatedPerWindow: CSV_EXPORT_TEMPLATE_CREATIONS_PER_HOUR,
        creationWindow: HOURLY_CREATION_WINDOW,
        pluralEntityName: "export templates",
      });
      if (creationLimitMessage) return { success: false as const, message: creationLimitMessage };
      const values = toCsvExportTemplateValues(await allowedTemplateInput(tx, orgId, isMarketplaceEnabled, input.data), game.id);
      const [created] = await tx
        .insert(csvExportTemplates)
        .values({ ...values, orgId })
        .returning({ id: csvExportTemplates.id });
      await audit.record({
        entityType: "csvExportTemplate",
        entityId: created.id,
        action: CONFIG_AUDIT_ACTIONS.csvExportTemplate.created,
        after: values,
      });
      return { success: true as const, data: await loadVisibleTemplates(tx, orgId, isMarketplaceEnabled) };
    });
    return c.json(result);
  })
  .put("/:guid", async (c) => {
    if (!(await isEnabledFor(c))) return c.json(UNAVAILABLE, 404);
    const input = csvExportTemplateInputSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json(INVALID, 400);
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    if (!UUID_PATTERN.test(guid)) return c.json(INVALID, 400);
    const isMarketplaceEnabled = await isMarketplaceEnabledFor(c);
    const result = await auditedQuery(c, async (tx, audit) => {
      const before = await tx.query.csvExportTemplates.findFirst({ where: liveCsvExportTemplateOf(orgId, guid) });
      if (!before) return { success: false as const, message: CSV_EXPORT_TEMPLATE_NOT_FOUND_MESSAGE };
      const game = await findCsvExportTemplateGame(tx, input.data.gameGuid);
      if (!game) return { success: false as const, message: CSV_EXPORT_TEMPLATE_GAME_NOT_FOUND_MESSAGE };
      if (!hasOnlyTemplateFields(input.data.columns, game.fieldDefinitions))
        return { success: false as const, message: CSV_EXPORT_TEMPLATE_UNKNOWN_FIELD_MESSAGE };
      const values = toCsvExportTemplateValues(await allowedTemplateInput(tx, orgId, isMarketplaceEnabled, input.data), game.id);
      await tx
        .update(csvExportTemplates)
        .set({ ...values, updatedAt: new Date() })
        .where(eq(csvExportTemplates.id, before.id));
      await audit.record({
        entityType: "csvExportTemplate",
        entityId: before.id,
        action: CONFIG_AUDIT_ACTIONS.csvExportTemplate.updated,
        before: { name: before.name, gameId: before.gameId, marketplace: before.marketplace, columns: before.columns },
        after: values,
      });
      return { success: true as const, data: await loadVisibleTemplates(tx, orgId, isMarketplaceEnabled) };
    });
    return c.json(result);
  })
  .delete("/:guid", async (c) => {
    if (!(await isEnabledFor(c))) return c.json(UNAVAILABLE, 404);
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    if (!UUID_PATTERN.test(guid)) return c.json(INVALID, 400);
    const isMarketplaceEnabled = await isMarketplaceEnabledFor(c);
    const result = await auditedQuery(c, async (tx, audit) => {
      const [deleted] = await tx
        .update(csvExportTemplates)
        .set({ isDeleted: true, updatedAt: new Date() })
        .where(liveCsvExportTemplateOf(orgId, guid))
        .returning({ id: csvExportTemplates.id, name: csvExportTemplates.name });
      if (!deleted) return { success: false as const, message: CSV_EXPORT_TEMPLATE_NOT_FOUND_MESSAGE };
      await audit.record({
        entityType: "csvExportTemplate",
        entityId: deleted.id,
        action: CONFIG_AUDIT_ACTIONS.csvExportTemplate.deleted,
        before: { name: deleted.name },
      });
      return { success: true as const, data: await loadVisibleTemplates(tx, orgId, isMarketplaceEnabled) };
    });
    return c.json(result);
  });
