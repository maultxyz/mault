import { and, eq, or } from "drizzle-orm";
import { authProvider } from "../../auth";
import { db } from "../../db";
import { bulkJobs, collectionCards, sandboxOrganizations } from "../../db/schema";
import { bulkJobRowColumns, createBulkJob, markBulkJobRunning } from "../bulk-jobs/jobs";
import { announceAndStartBulkJob } from "../bulk-jobs/runner";
import type { BulkJobRow } from "../interfaces/bulk-jobs";
import type { SandboxJobStarter } from "../interfaces/sandbox-organizations";
import { sandboxJobActor } from "./job-actor";

export async function startSandboxDeletion(
  sandboxOrgId: string,
  starter: SandboxJobStarter,
): Promise<boolean> {
  const [name] = (await authProvider.getOrganisationNames([sandboxOrgId])).values();
  const { isSandbox, job } = await db.transaction(
    async (tx): Promise<{ isSandbox: boolean; job: BulkJobRow | null }> => {
      const [sandbox] = await tx
        .select({ orgId: sandboxOrganizations.orgId })
        .from(sandboxOrganizations)
        .where(eq(sandboxOrganizations.orgId, sandboxOrgId))
        .for("update");
      if (!sandbox) return { isSandbox: false, job: null };
      const [existingJob] = await tx
        .select(bulkJobRowColumns)
        .from(bulkJobs)
        .where(and(eq(bulkJobs.subjectGuid, sandboxOrgId), eq(bulkJobs.kind, "sandboxDelete")));
      if (existingJob) {
        if (existingJob.status !== "failed") return { isSandbox: true, job: null };
        await markBulkJobRunning(tx, existingJob.id);
        return { isSandbox: true, job: { ...existingJob, status: "running" } };
      }
      await tx
        .delete(bulkJobs)
        .where(
          or(
            eq(bulkJobs.orgId, sandboxOrgId),
            and(eq(bulkJobs.subjectGuid, sandboxOrgId), eq(bulkJobs.kind, "sandboxCopy")),
          ),
        );
      await authProvider.removeAllMembers(tx, sandboxOrgId);
      const cards = await tx
        .select({ id: collectionCards.id })
        .from(collectionCards)
        .where(eq(collectionCards.orgId, sandboxOrgId))
        .orderBy(collectionCards.id);
      const newJob = await createBulkJob(tx, {
        orgId: starter.orgId,
        subjectGuid: sandboxOrgId,
        subjectName: name ?? "",
        plan: { kind: "sandboxDelete", sandboxOrgId, items: cards.map((card) => card.id) },
        actor: sandboxJobActor(starter),
      });
      return { isSandbox: true, job: newJob };
    },
  );
  if (job) announceAndStartBulkJob(job);
  return isSandbox;
}
