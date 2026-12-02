import { Hono } from "hono";
import {
  isCollectionValueSnapshotDue,
  writeCollectionValueSnapshots,
} from "../../lib/collection-value-snapshots";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { loadCachedOrgOverview } from "../../lib/org-overview";
import { loadCachedWidgetSummary } from "../../lib/widget-summary";
import {
  isPlatformStaff,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";

const router = new Hono<AppEnv>()
  .get("/", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const { scanCalendar, ...overview } = await loadCachedOrgOverview(c.get("jwtClaims"), orgId);
    const showsScanCalendar = isFeatureEnabled("scanCalendar", {
      orgId,
      isStaff: await isPlatformStaff(c.get("userId")),
    });
    return c.json({ success: true, data: showsScanCalendar ? { ...overview, scanCalendar } : overview });
  })
  .get("/widgets", requireAuth, requireOrg, async (c) => {
    const orgId = c.get("orgId");
    const { summary, currency, collectionValues, isValuePending } = await loadCachedWidgetSummary(
      c.get("jwtClaims"),
      orgId,
      { includeCollectionSummaries: c.req.query("includeCollectionSummaries") !== "false" },
    );
    if (!isValuePending && isCollectionValueSnapshotDue(orgId)) {
      void writeCollectionValueSnapshots(orgId, currency, collectionValues).catch(
        (err) => console.error("[overview] collection value snapshot:", err),
      );
    }
    return c.json({ success: true, data: summary });
  });

export { router as overviewRouter };
