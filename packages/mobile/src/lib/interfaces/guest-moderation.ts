import type { GuestModerationTarget, GuestReportFormValues } from "@magic-vault/shared";

export interface GuestBlockChange {
  target: GuestModerationTarget;
  guestName: string;
  blocks: boolean;
}

export interface GuestReportSubmission {
  target: GuestModerationTarget;
  report: GuestReportFormValues;
}

export interface GuestModerationRowsProps {
  target: GuestModerationTarget;
  guestName: string;
  isGuestBlocked: boolean;
}

export interface GuestReportSheetProps {
  target: GuestModerationTarget | null;
  guestName: string;
  onClose: () => void;
}
