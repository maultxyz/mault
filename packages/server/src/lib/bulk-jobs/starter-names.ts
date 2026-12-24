import type { BulkJob } from "@magic-vault/shared";
import { getUserDisplayName } from "../../middleware/auth";

export async function withStarterNames(jobs: BulkJob[]): Promise<BulkJob[]> {
  const userIds = [...new Set(jobs.flatMap((job) => job.startedByUserId ?? []))];
  const names = new Map(
    await Promise.all(userIds.map(async (userId) => [userId, await getUserDisplayName(userId)] as const)),
  );
  return jobs.map((job) => ({
    ...job,
    startedByName: job.startedByUserId ? (names.get(job.startedByUserId) ?? null) : null,
  }));
}
