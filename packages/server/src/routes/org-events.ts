import {
  ORG_EVENTS_MAX,
  canManageOrgSettings,
  orgEventFormSchema,
  type OrgEvent,
  type Result,
} from "@magic-vault/shared";
import { eq, sql } from "drizzle-orm";
import { Hono, type Context } from "hono";
import { createMiddleware } from "hono/factory";
import { authQuery, type Transaction } from "../db";
import { orgEvents } from "../db/schema";
import { auditedQuery } from "../lib/audit/audited-query";
import { CONFIG_AUDIT_ACTIONS } from "../lib/constants/audit";
import { HOURLY_CREATION_WINDOW, ORG_EVENT_CREATIONS_PER_HOUR } from "../lib/constants/org-creation-limits";
import {
  ORG_EVENT_INVALID_MESSAGE,
  ORG_EVENT_NOT_FOUND_MESSAGE,
  ORG_EVENTS_FORBIDDEN_MESSAGE,
  ORG_EVENTS_UNAVAILABLE_MESSAGE,
} from "../lib/constants/org-events";
import { UUID_PATTERN } from "../lib/constants/validation";
import { isFeatureEnabled } from "../lib/feature-flags";
import type { AuditRecorder } from "../lib/interfaces/audit";
import { orgCreationLimitMessage } from "../lib/org-creation-limits";
import { liveOrgEventOf, loadOrgEvents, toOrgEventValues } from "../lib/org-events";
import { findOrgProfileRow, forgetOrgProfile } from "../lib/org-profiles";
import {
  isPlatformStaff,
  rejectAccountChangesWhileImpersonating,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../middleware/auth";

const failure = (message: string): Result<OrgEvent[]> => ({ success: false, message });

const requireOrgEvents = createMiddleware<AppEnv>(async (c, next) => {
  const isEnabled = isFeatureEnabled("publicEvents", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
  if (!isEnabled) return c.json(failure(ORG_EVENTS_UNAVAILABLE_MESSAGE), 404);
  await next();
});

const requireOrgEventsManager = createMiddleware<AppEnv>(async (c, next) => {
  if (!canManageOrgSettings(c.get("orgRole"))) return c.json(failure(ORG_EVENTS_FORBIDDEN_MESSAGE));
  await next();
});

async function readOrgEventInput(c: Context<AppEnv>) {
  return orgEventFormSchema.safeParse(await c.req.json().catch(() => null));
}

async function changeOrgEvents(
  c: Context<AppEnv>,
  change: (tx: Transaction, audit: AuditRecorder) => Promise<string | null>,
) {
  const orgId = c.get("orgId");
  const { result, handle } = await auditedQuery(c, async (tx, audit) => {
    const errorMessage = await change(tx, audit);
    if (errorMessage) return { result: failure(errorMessage), handle: null };
    const data = await loadOrgEvents(tx, orgId);
    const profile = await findOrgProfileRow(tx, orgId);
    const saved: Result<OrgEvent[]> = { success: true, message: "Saved.", data };
    return { result: saved, handle: profile?.handle ?? null };
  });
  if (handle) forgetOrgProfile(handle);
  return c.json(result);
}

export const orgEventsRouter = new Hono<AppEnv>()
  .use("*", requireAuth, requireOrg, requireOrgEvents)
  .get("/", async (c) => {
    const data = await authQuery(c.get("jwtClaims"), (tx) => loadOrgEvents(tx, c.get("orgId")));
    const result: Result<OrgEvent[]> = { success: true, message: "Loaded.", data };
    return c.json(result);
  })
  .post("/", rejectAccountChangesWhileImpersonating, requireOrgEventsManager, async (c) => {
    const input = await readOrgEventInput(c);
    if (!input.success) return c.json(failure(ORG_EVENT_INVALID_MESSAGE), 400);
    const orgId = c.get("orgId");
    return changeOrgEvents(c, async (tx, audit) => {
      const creationLimitMessage = await orgCreationLimitMessage(tx, {
        table: orgEvents,
        orgIdColumn: orgEvents.orgId,
        createdAtColumn: orgEvents.createdAt,
        liveRowCondition: sql`${orgEvents.isDeleted} = false`,
        lockName: "org-events",
        orgId,
        maxLiveRows: ORG_EVENTS_MAX,
        maxRowsCreatedPerWindow: ORG_EVENT_CREATIONS_PER_HOUR,
        creationWindow: HOURLY_CREATION_WINDOW,
        pluralEntityName: "events",
      });
      if (creationLimitMessage) return creationLimitMessage;
      const values = toOrgEventValues(input.data);
      const [created] = await tx
        .insert(orgEvents)
        .values({ ...values, orgId })
        .returning({ id: orgEvents.id });
      await audit.record({
        entityType: "orgEvent",
        entityId: created.id,
        action: CONFIG_AUDIT_ACTIONS.orgEvent.created,
        after: values,
      });
      return null;
    });
  })
  .put("/:guid", rejectAccountChangesWhileImpersonating, requireOrgEventsManager, async (c) => {
    const guid = c.req.param("guid");
    const input = await readOrgEventInput(c);
    if (!input.success || !UUID_PATTERN.test(guid)) return c.json(failure(ORG_EVENT_INVALID_MESSAGE), 400);
    return changeOrgEvents(c, async (tx, audit) => {
      const [before] = await tx.select().from(orgEvents).where(liveOrgEventOf(c.get("orgId"), guid)).limit(1);
      if (!before) return ORG_EVENT_NOT_FOUND_MESSAGE;
      const values = toOrgEventValues(input.data);
      await tx.update(orgEvents).set({ ...values, updatedAt: new Date() }).where(eq(orgEvents.id, before.id));
      await audit.record({
        entityType: "orgEvent",
        entityId: before.id,
        action: CONFIG_AUDIT_ACTIONS.orgEvent.updated,
        before,
        after: values,
      });
      return null;
    });
  })
  .delete("/:guid", rejectAccountChangesWhileImpersonating, requireOrgEventsManager, async (c) => {
    const guid = c.req.param("guid");
    if (!UUID_PATTERN.test(guid)) return c.json(failure(ORG_EVENT_INVALID_MESSAGE), 400);
    return changeOrgEvents(c, async (tx, audit) => {
      const [deleted] = await tx
        .update(orgEvents)
        .set({ isDeleted: true, updatedAt: new Date() })
        .where(liveOrgEventOf(c.get("orgId"), guid))
        .returning({ id: orgEvents.id, title: orgEvents.title });
      if (!deleted) return ORG_EVENT_NOT_FOUND_MESSAGE;
      await audit.record({
        entityType: "orgEvent",
        entityId: deleted.id,
        action: CONFIG_AUDIT_ACTIONS.orgEvent.deleted,
        before: { title: deleted.title },
      });
      return null;
    });
  });
