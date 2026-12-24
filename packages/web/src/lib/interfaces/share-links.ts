import type {
  OrgShareLink,
  ShareLinkPurpose,
  StorageShareLinkInfo,
  CardShareLinkInfo,
  SharedCardLink,
} from "@magic-vault/shared";
import type { MonitorLinkFormValues } from "@/schemas/monitor-link.schema";
import type { Button } from "@/components/ui/button";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import type { UseFormReturn } from "react-hook-form";

export interface CreatedShareLink {
  guid: string;
  url: string;
  displayUrl: string | null;
  expiresAt: string;
}

export interface ShareLinkOptions {
  purpose: ShareLinkPurpose;
  expiresInDays: number;
  expiresInHours: number;
  showPrices: boolean;
  showsScans: boolean;
  showsStats: boolean;
  requireGuestContact: boolean;
  requireGuestAccount: boolean;
  label: string;
  isPublic: boolean;
}

export interface ShareLinkDialogProps {
  subjectGuid: string;
  title: string;
  description: string;
  renderTrigger?: (activeLinkCount: number) => ReactElement;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  revokedMessage: string;
  createLink: (options: ShareLinkOptions) => Promise<CreatedShareLink>;
  revokeLinks: () => Promise<void>;
  sharedCardsCollectionGuid?: string;
  startsWithNewTradeLink?: boolean;
  canHideStats?: boolean;
}

export interface ShareStorageLinkDialogProps {
  locationGuid: string;
  renderTrigger?: (activeLinkCount: number) => ReactElement;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  startsWithNewTradeLink?: boolean;
}

export interface SharedCardLinkListProps {
  collectionGuid: string;
}

export interface SharedCardLinkRowProps {
  link: SharedCardLink;
  isRevoking: boolean;
  onCopy: (link: SharedCardLink) => void;
  onRevoke: (link: SharedCardLink) => void;
}

export type ShareLinkDialogTab = "links" | "cards";

export type SharedCardLinkState =
  | { status: "checking" }
  | { status: "invalid" }
  | { status: "failed" }
  | { status: "valid"; info: CardShareLinkInfo };

export type ShareLinkTriggerButtonProps = ComponentProps<typeof Button> & {
  label: string;
  activeLinkCount: number;
  showsTitle?: boolean;
};

export type SharedStorageLinkState =
  | { status: "checking" }
  | { status: "invalid" }
  | { status: "failed" }
  | { status: "valid"; info: StorageShareLinkInfo };

export type ShareLinkCheckStatus = "checking" | "invalid" | "failed";

export interface ShareLinkStatusScreenProps {
  status: ShareLinkCheckStatus;
  invalidTitle: string;
  invalidDescription: string;
  onRetry: () => void;
}



export interface ShareLinkQrProps {
  url: string;
  expiresAt: string;
}

export interface ShareLinkRowProps {
  link: OrgShareLink;
  isRevoking: boolean;
  onShowQr: (link: OrgShareLink) => void;
  onRevoke: (link: OrgShareLink) => void;
  showsSubject?: boolean;
}

export interface TradeLinksDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface ShareLinkDetailsData {
  guid: string;
  url: string;
  displayUrl: string | null;
  expiresAt: string;
  purpose: ShareLinkPurpose;
  showsPrices: boolean;
  showsScans: boolean;
  showsStats: boolean;
}

export interface ShareLinkDetailsProps {
  details: ShareLinkDetailsData;
}

export interface ShareLinkFormProps {
  formId: string;
  form: UseFormReturn<MonitorLinkFormValues>;
  onSubmit: (values: MonitorLinkFormValues) => Promise<void>;
  canHideStats: boolean;
}

export type ShareLinkDialogView = "links" | "new" | "link";

export interface ShareLinkListProps {
  subjectGuid: string;
  onShowQr: (link: OrgShareLink) => void;
  emptyAction?: ReactNode;
}

export type PublicShareLinkCredentialsState =
  | { status: "checking" | "invalid" | "failed"; retry: () => void }
  | { status: "ready"; subjectGuid: string; token: string; retry: () => void };
