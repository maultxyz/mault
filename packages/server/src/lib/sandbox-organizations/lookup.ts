import type { AdminOrganizationSummary, OrganizationSandboxInfo, SandboxStatus } from "@magic-vault/shared";
import { and, eq, inArray, sql, type SQL } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";
import { authProvider } from "../../auth";
import { db } from "../../db";
import { bulkJobs, sandboxOrganizations } from "../../db/schema";

export async function isSandboxOrganization(orgId: string): Promise<boolean> {
  const [row] = await db
    .select({ orgId: sandboxOrganizations.orgId })
    .from(sandboxOrganizations)
    .where(eq(sandboxOrganizations.orgId, orgId))
    .limit(1);
  return !!row;
}

export async function listSandboxOrganizationIds(): Promise<string[]> {
  const rows = await db.select({ orgId: sandboxOrganizations.orgId }).from(sandboxOrganizations);
  return rows.map((row) => row.orgId);
}

export function notInSandboxOrganizationSql(orgIdColumn: PgColumn): SQL {
  return sql`NOT EXISTS (
    SELECT 1 FROM ${sandboxOrganizations} WHERE ${sandboxOrganizations.orgId} = ${orgIdColumn}
  )`;
}

function sandboxStatus({
  jobKind,
  jobStatus,
}: {
  jobKind: string | null;
  jobStatus: string | null;
}): SandboxStatus {
  if (!jobKind) return "ready";
  const hasFailed = jobStatus === "failed";
  if (jobKind === "sandboxDelete") return hasFailed ? "deleteFailed" : "deleting";
  return hasFailed ? "copyFailed" : "copying";
}

export async function withSandboxInfo(
  organizations: AdminOrganizationSummary[],
): Promise<AdminOrganizationSummary[]> {
  if (organizations.length === 0) return organizations;
  const sandboxes = await db
    .select({
      orgId: sandboxOrganizations.orgId,
      sourceOrgId: sandboxOrganizations.sourceOrgId,
      createdAt: sandboxOrganizations.createdAt,
      jobKind: bulkJobs.kind,
      jobStatus: bulkJobs.status,
    })
    .from(sandboxOrganizations)
    .leftJoin(
      bulkJobs,
      and(
        sql`${bulkJobs.subjectGuid}::text = ${sandboxOrganizations.orgId}`,
        inArray(bulkJobs.kind, ["sandboxCopy", "sandboxDelete"]),
      ),
    )
    .where(inArray(sandboxOrganizations.orgId, organizations.map((organization) => organization.id)));
  if (sandboxes.length === 0) return organizations;
  const sourceNames = await authProvider.getOrganisationNames([
    ...new Set(sandboxes.map((sandbox) => sandbox.sourceOrgId)),
  ]);
  const infoByOrgId = new Map(
    sandboxes.map((sandbox): [string, OrganizationSandboxInfo] => [
      sandbox.orgId,
      {
        sourceOrganizationName: sourceNames.get(sandbox.sourceOrgId) ?? null,
        createdAt: sandbox.createdAt.toISOString(),
        status: sandboxStatus(sandbox),
      },
    ]),
  );
  return organizations.map((organization) => {
    const sandbox = infoByOrgId.get(organization.id);
    return sandbox ? { ...organization, sandbox } : organization;
  });
}
