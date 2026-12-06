import type { SQL } from "drizzle-orm";
import type { AnyPgColumn, PgTable } from "drizzle-orm/pg-core";

export type OrgCreationLimitExceeded = "liveRows" | "creationRate";

export interface OrgCreationLimitCheck {
  table: PgTable;
  orgIdColumn: AnyPgColumn;
  createdAtColumn: AnyPgColumn;
  liveRowCondition: SQL;
  lockName: string;
  orgId: string;
  maxLiveRows: number;
  maxRowsCreatedPerWindow: number;
  creationWindow: string;
  newRowCount?: number;
}

export interface OrgCreationLimitMessageCheck extends OrgCreationLimitCheck {
  pluralEntityName: string;
}
