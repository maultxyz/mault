import {
  CONTENT_REPORT_STATUSES,
  PLATFORM_STAFF_ROLES,
  type ContentReportStatus,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { CONTENT_REPORT_NOT_FOUND_MESSAGE } from "../../lib/constants/guest-moderation";
import { listContentReports, resolveContentReport } from "../../lib/guest-moderation";
import { requireAuth, requireRole, type AppEnv } from "../../middleware/auth";
import { isUuid } from "../collections/cards-query";

function isContentReportStatus(value: string): value is ContentReportStatus {
  return (CONTENT_REPORT_STATUSES as readonly string[]).includes(value);
}

export const contentReportsRoute = new Hono<AppEnv>()
  .get("/content-reports", requireAuth, requireRole(...PLATFORM_STAFF_ROLES), async (c) => {
    const requested = c.req.query("status") ?? "";
    const status = isContentReportStatus(requested) ? requested : "open";
    return c.json({ success: true, data: await listContentReports(status) });
  })
  .post(
    "/content-reports/:guid/resolve",
    requireAuth,
    requireRole(...PLATFORM_STAFF_ROLES),
    async (c) => {
      const guid = c.req.param("guid");
      if (!isUuid(guid) || !(await resolveContentReport(guid, c.get("userId")))) {
        return c.json({ success: false, message: CONTENT_REPORT_NOT_FOUND_MESSAGE }, 404);
      }
      return c.json({ success: true, data: null });
    },
  );
