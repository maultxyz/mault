import type { SQL } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";

export interface SandboxCopyScope {
  sourceOrgId: string;
  sandboxOrgId: string;
}

export interface OrgRowsCopy {
  table: PgTable;
  overrides?: Record<string, SQL>;
  where?: SQL;
}

export type SandboxCopyItem =
  | ["file", string]
  | ["unmatchedCard", number]
  | ["card", number];

export interface SandboxImageKeyRow {
  capturedImageKey: string | null;
  capturedBackImageKey: string | null;
}

export type SandboxCreationResult =
  | { status: "created"; organization: { id: string; name: string } }
  | { status: "notFound" }
  | { status: "isSandbox" };

export interface SandboxJobStarter {
  orgId: string;
  userId: string;
}
