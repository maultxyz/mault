import { and, eq, inArray, sql } from "drizzle-orm";
import { authProvider } from "../../auth";
import { collectionCards, platformFeatureFlags } from "../../db/schema";
import { SANDBOX_DELETE_CHUNK_SIZE } from "../constants/sandbox-organizations";
import { refreshFeatureFlags } from "../feature-flags";
import type { BulkJobHandler, SandboxDeleteJobPlan } from "../interfaces/bulk-jobs";
import { purgeOrgData, purgeOrgServerData } from "../org-purge";
import { invalidateOrgReadCaches } from "../org-read-cache";
import { deleteScanImagePrefix, orgScanImagePrefix } from "../scan-images";
import { removeOrgScanPhotoZips } from "../scan-photo-zip-files";
import { detachOrgScanStats } from "../scan-stats";

export const sandboxDeleteJobHandler: BulkJobHandler<SandboxDeleteJobPlan> = {
  chunkSize: SANDBOX_DELETE_CHUNK_SIZE,
  finishChangesNonCardData: false,
  leavesCardsUnchanged: true,
  async runChunk(tx, _audit, { job, items }) {
    await tx
      .delete(collectionCards)
      .where(and(eq(collectionCards.orgId, job.plan.sandboxOrgId), inArray(collectionCards.id, items)));
    return () => {};
  },
  async finish(tx, _audit, { plan: { sandboxOrgId: orgId } }) {
    await purgeOrgData(tx, orgId);
    await purgeOrgServerData(orgId, tx);
    await detachOrgScanStats(orgId, tx);
    await authProvider.deleteOrganisation(tx, orgId);
    await tx
      .update(platformFeatureFlags)
      .set({ organizationIds: sql`array_remove(${platformFeatureFlags.organizationIds}, ${orgId}::text)` })
      .where(sql`${orgId}::text = ANY(${platformFeatureFlags.organizationIds})`);
    return () => {
      deleteScanImagePrefix(orgScanImagePrefix(orgId));
      removeOrgScanPhotoZips(orgId);
      invalidateOrgReadCaches(orgId);
      void refreshFeatureFlags().catch((error: unknown) =>
        console.error("Couldn't refresh feature flags after deleting a sandbox", error),
      );
    };
  },
};
