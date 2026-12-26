import type { SQL } from "drizzle-orm";
import type { REMOVED_CARD_AUDIT_ACTIONS } from "../constants/audit";
import type { AuditEntityType } from "./audit";

export interface RemovedCardSource {
  entityType: Extract<AuditEntityType, "fulfilmentOrder" | "cardReservation" | "intakeLot">;
  entityId: SQL;
}

export type RemovedCardSnapshotAction = (typeof REMOVED_CARD_AUDIT_ACTIONS)["removed" | "leftIntake"];

export interface RemovedCardOwner {
  entityType: RemovedCardSource["entityType"];
  entityIds: number[];
}

export interface RestoredCard {
  rowId: number;
  scanId: string;
  collectionGuid: string;
}

export type RestoreRemovedCardsResult =
  | { status: "restored"; cards: RestoredCard[] }
  | { status: "collection-gone" };
