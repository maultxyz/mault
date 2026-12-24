import { isIntakeBulkJob, type BulkJob } from "@magic-vault/shared";
import { Hono } from "hono";
import { authQuery } from "../db";
import { auditedQuery } from "../lib/audit/audited-query";
import { findBulkJob, listBulkJobs, toBulkJob } from "../lib/bulk-jobs/jobs";
import { BulkJobStarter } from "../lib/bulk-jobs/queue";
import { resumeStalledBulkJobsSoon } from "../lib/bulk-jobs/runner";
import { loadBusinessAccess } from "../lib/business-access";
import { BULK_JOB_NOT_FOUND_MESSAGE } from "../lib/constants/bulk-jobs";
import { BUSINESS_FORBIDDEN_RESULT } from "../lib/constants/business";
import { UUID_PATTERN } from "../lib/constants/validation";
import { requireAuth, requireOrg, type AppEnv } from "../middleware/auth";

export const bulkJobsRouter = new Hono<AppEnv>()
  .get("/", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const rows = await authQuery(c.get("jwtClaims"), (tx) => listBulkJobs(tx, orgId));
    if (rows.length > 0) resumeStalledBulkJobsSoon(orgId);
    const data: BulkJob[] = rows.map(toBulkJob);
    return c.json({ success: true, data });
  })
  .post("/:guid/retry", requireAuth, requireOrg, async (c) => {
    const guid = c.req.param("guid");
    if (!UUID_PATTERN.test(guid)) {
      return c.json({ success: false, message: BULK_JOB_NOT_FOUND_MESSAGE }, 404);
    }
    const jobs = new BulkJobStarter();
    const result = await auditedQuery(c, async (tx) => {
      const orgId = c.get("orgId");
      const row = await findBulkJob(tx, orgId, guid);
      if (!row) return { success: false, message: BULK_JOB_NOT_FOUND_MESSAGE };
      if (isIntakeBulkJob(row)) {
        const access = await loadBusinessAccess(tx, orgId, c.get("orgRole"));
        if (!access.canAcceptIntake) return BUSINESS_FORBIDDEN_RESULT;
      }
      return { success: true, data: await jobs.retry(tx, row) };
    });
    jobs.startAfterCommit();
    return c.json(result);
  });
