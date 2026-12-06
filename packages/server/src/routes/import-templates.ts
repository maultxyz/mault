import { Hono } from "hono";
import { and, asc, eq, sql } from "drizzle-orm";
import { importTemplates } from "../db/schema";
import { authQuery } from "../db";
import { UUID_PATTERN } from "../lib/constants/validation";
import {
  HOURLY_CREATION_WINDOW,
  IMPORT_TEMPLATE_CREATIONS_PER_HOUR,
  IMPORT_TEMPLATES_PER_ORG_LIMIT,
} from "../lib/constants/org-creation-limits";
import { orgCreationLimitMessage } from "../lib/org-creation-limits";
import { importTemplateInputSchema } from "@magic-vault/shared";
import { requireAuth, requireOrg, type AppEnv } from "../middleware/auth";

export const importTemplatesRouter = new Hono<AppEnv>()
  .get("/", requireAuth, requireOrg, async (c) => {
    const type = c.req.query("type");
    const data = await authQuery(c.get("jwtClaims"), (tx) =>
      tx
        .select({
          guid: importTemplates.guid,
          name: importTemplates.name,
          type: importTemplates.type,
          mapping: importTemplates.mapping,
          createdAt: importTemplates.createdAt,
          updatedAt: importTemplates.updatedAt,
        })
        .from(importTemplates)
        .where(
          type
            ? and(
                eq(importTemplates.orgId, c.get("orgId")),
                eq(importTemplates.isDeleted, false),
                eq(importTemplates.type, type),
              )
            : and(
                eq(importTemplates.orgId, c.get("orgId")),
                eq(importTemplates.isDeleted, false),
              ),
        )
        .orderBy(asc(importTemplates.name)),
    );
    return c.json({ success: true, data });
  })
  .post("/", requireAuth, requireOrg, async (c) => {
    const parsed = importTemplateInputSchema.safeParse(await c.req.json());
    if (!parsed.success) {
      return c.json({ success: false, message: "Invalid template." }, 400);
    }
    const { name, type, mapping } = parsed.data;
    const saved = await authQuery(c.get("jwtClaims"), async (tx) => {
      const existing = await tx
        .select({ guid: importTemplates.guid })
        .from(importTemplates)
        .where(
          and(
            eq(importTemplates.orgId, c.get("orgId")),
            eq(importTemplates.type, type),
            eq(importTemplates.isDeleted, false),
            sql`lower(${importTemplates.name}) = lower(${name})`,
          ),
        );
      if (existing.length > 0) {
        await tx
          .update(importTemplates)
          .set({ name, mapping, updatedAt: new Date() })
          .where(eq(importTemplates.guid, existing[0].guid));
        return { guid: existing[0].guid };
      }
      const limitMessage = await orgCreationLimitMessage(tx, {
        table: importTemplates,
        orgIdColumn: importTemplates.orgId,
        createdAtColumn: importTemplates.createdAt,
        liveRowCondition: sql`${importTemplates.isDeleted} = false`,
        lockName: "import-templates",
        orgId: c.get("orgId"),
        maxLiveRows: IMPORT_TEMPLATES_PER_ORG_LIMIT,
        maxRowsCreatedPerWindow: IMPORT_TEMPLATE_CREATIONS_PER_HOUR,
        creationWindow: HOURLY_CREATION_WINDOW,
        pluralEntityName: "import templates",
      });
      if (limitMessage) return { limitMessage };
      const [row] = await tx
        .insert(importTemplates)
        .values({ orgId: c.get("orgId"), name, type, mapping })
        .returning({ guid: importTemplates.guid });
      return { guid: row.guid };
    });
    if ("limitMessage" in saved) {
      return c.json({ success: false, message: saved.limitMessage });
    }
    return c.json({ success: true, data: { guid: saved.guid } });
  })
  .delete("/:guid", requireAuth, requireOrg, async (c) => {
    const guid = c.req.param("guid");
    if (!UUID_PATTERN.test(guid)) {
      return c.json({ success: false, message: "Invalid template." }, 400);
    }
    const deleted = await authQuery(c.get("jwtClaims"), async (tx) => {
      const rows = await tx
        .update(importTemplates)
        .set({ isDeleted: true, updatedAt: new Date() })
        .where(
          and(
            eq(importTemplates.guid, guid),
            eq(importTemplates.orgId, c.get("orgId")),
          ),
        )
        .returning({ guid: importTemplates.guid });
      return rows.length > 0;
    });
    if (!deleted) {
      return c.json({ success: false, message: "Import template not found." }, 404);
    }
    return c.json({ success: true });
  });
