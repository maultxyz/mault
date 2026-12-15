import type {
  ContentReport,
  GuestModerationTarget,
  GuestReportFormValues,
} from "@magic-vault/shared";

export interface GuestBlockChange {
  target: GuestModerationTarget;
  guestName: string;
  blocks: boolean;
}

export interface GuestReportSubmission {
  target: GuestModerationTarget;
  report: GuestReportFormValues;
}

export type GuestModerationMenuProps = GuestModerationActionsProps;

export interface GuestModerationActionsProps {
  target: GuestModerationTarget;
  guestName: string;
  isGuestBlocked: boolean;
}

export interface GuestReportDialogProps {
  target: GuestModerationTarget;
  guestName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface ContentReportRowProps {
  report: ContentReport;
}
