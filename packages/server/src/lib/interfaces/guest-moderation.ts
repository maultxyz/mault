import type {
  GuestModerationSource,
  GuestModerationTarget,
  GuestReportFormValues,
} from "@magic-vault/shared";
import type { Transaction } from "../../db";

export type GuestModerationPermissionCheck = (tx: Transaction) => Promise<boolean>;

export interface ModeratedGuest {
  guestName: string;
  guestContact: string;
  guestNote: string | null;
  guestKeyHash: string;
  guestUserId: string | null;
}

export interface BlockedGuestLookup {
  guestKeyHashes: ReadonlySet<string>;
  guestUserIds: ReadonlySet<string>;
}

export interface GuestModerationInput {
  orgId: string;
  userId: string;
  target: GuestModerationTarget;
}

export interface GuestReportInput extends GuestModerationInput {
  report: GuestReportFormValues;
}

export type GuestModerationAction = "block" | "unblock" | "report";

export type GuestModerationOutcome = "done" | "not-found" | "forbidden";

export interface GuestModerationResult {
  outcome: GuestModerationOutcome;
  reportedGuest: ModeratedGuest | null;
}

export interface GuestModerationRequest {
  source: GuestModerationSource;
  guid: string;
  action: GuestModerationAction;
  changedEvent: string;
  changedPayload: unknown;
  forbiddenResponse: Record<string, unknown>;
  canModerate: GuestModerationPermissionCheck;
}
