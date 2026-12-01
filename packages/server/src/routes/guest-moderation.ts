import { guestReportFormSchema, type GuestReportFormValues } from "@magic-vault/shared";
import type { Context } from "hono";
import { auditedQuery } from "../lib/audit/audited-query";
import {
  GUEST_MODERATION_NOT_FOUND_MESSAGE,
  GUEST_MODERATION_UNAVAILABLE_MESSAGE,
  GUEST_REPORT_INVALID_MESSAGE,
} from "../lib/constants/guest-moderation";
import { isFeatureEnabled } from "../lib/feature-flags";
import {
  blockGuest,
  findGuestToReport,
  saveContentReport,
  unblockGuest,
} from "../lib/guest-moderation";
import type {
  GuestModerationRequest,
  GuestModerationResult,
} from "../lib/interfaces/guest-moderation";
import { emitToOrg } from "../lib/session-stream";
import { isPlatformStaff, type AppEnv } from "../middleware/auth";
import { isUuid } from "./collections/cards-query";

export async function isGuestModerationEnabled(c: Context<AppEnv>): Promise<boolean> {
  return isFeatureEnabled("guestModeration", {
    orgId: c.get("orgId"),
    isStaff: await isPlatformStaff(c.get("userId")),
  });
}

export async function moderateGuest(
  c: Context<AppEnv>,
  input: GuestModerationRequest,
) {
  if (!(await isGuestModerationEnabled(c))) {
    return c.json({ success: false, message: GUEST_MODERATION_UNAVAILABLE_MESSAGE }, 404);
  }
  if (!isUuid(input.guid)) {
    return c.json({ success: false, message: GUEST_MODERATION_NOT_FOUND_MESSAGE }, 404);
  }
  let report: GuestReportFormValues | null = null;
  if (input.action === "report") {
    const parsed = guestReportFormSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      return c.json({ success: false, message: GUEST_REPORT_INVALID_MESSAGE }, 400);
    }
    report = parsed.data;
  }
  const orgId = c.get("orgId");
  const moderation = { orgId, userId: c.get("userId"), target: { source: input.source, guid: input.guid } };
  const result = await auditedQuery(
    c,
    async (tx, audit): Promise<GuestModerationResult> => {
      if (!(await input.canModerate(tx))) return { outcome: "forbidden", reportedGuest: null };
      if (report) {
        const reportedGuest = await findGuestToReport(tx, audit, { ...moderation, report });
        return { outcome: reportedGuest ? "done" : "not-found", reportedGuest };
      }
      const changed =
        input.action === "block"
          ? await blockGuest(tx, audit, moderation)
          : await unblockGuest(tx, audit, moderation);
      return { outcome: changed ? "done" : "not-found", reportedGuest: null };
    },
  );
  if (result.outcome === "forbidden") return c.json(input.forbiddenResponse);
  if (result.outcome === "not-found") {
    return c.json({ success: false, message: GUEST_MODERATION_NOT_FOUND_MESSAGE }, 404);
  }
  if (report && result.reportedGuest) {
    await saveContentReport({ ...moderation, report }, result.reportedGuest);
  } else {
    emitToOrg(orgId, input.changedEvent, input.changedPayload);
  }
  return c.json({ success: true, data: null });
}
