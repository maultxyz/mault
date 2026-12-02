import type {
  CONTENT_REPORT_STATUSES,
  GUEST_MODERATION_SOURCES,
  GUEST_REPORT_REASONS,
} from "../constants/guest-moderation.constant";

export type GuestModerationSource = (typeof GUEST_MODERATION_SOURCES)[number];

export type GuestReportReason = (typeof GUEST_REPORT_REASONS)[number];

export type ContentReportStatus = (typeof CONTENT_REPORT_STATUSES)[number];

export type GuestModerationEndpoint = "block-guest" | "unblock-guest" | "report";

export interface GuestModerationTarget {
  source: GuestModerationSource;
  guid: string;
}

export interface GuestReportFormValues {
  reason: GuestReportReason;
  details: string;
}

export interface ContentReport {
  guid: string;
  status: ContentReportStatus;
  orgId: string;
  orgName: string | null;
  source: GuestModerationSource;
  sourceGuid: string;
  reason: GuestReportReason;
  details: string | null;
  guestName: string;
  guestContact: string;
  guestNote: string | null;
  guestUserId: string | null;
  reportedByUserId: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface BlockedGuest {
  guid: string;
  guestName: string;
  blockedAt: string;
}
