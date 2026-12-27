import type {
  MonitorLink,
  OrgShareLink,
  ShareLinkPurpose,
  ShortLinkDomainUse,
  StorageShareLinkInfo,
  CardShareLinkInfo,
  SharedCardLink,
} from "@magic-vault/shared";
import type { MonitorLinkFormValues } from "@/schemas/monitor-link.schema";
import type { Button } from "@/components/ui/button";
import type { ComponentProps, ReactElement } from "react";
import type { Control, UseFormReturn } from "react-hook-form";

export type CreatedShareLink = MonitorLink & Pick<OrgShareLink, "kind" | "subjectGuid">;

export interface ShareLinkPageProps {
  subjectParam?: string;
}

export interface BareShareLinkPageProps {
  linkGuid: string;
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
  shortDomain: string | null;
}

export interface ShortLinkDomainFieldProps {
  use: ShortLinkDomainUse;
  value: string | null;
  onChange: (shortLinkBaseUrl: string | null) => void;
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



export interface ShareLinkRowProps {
  link: OrgShareLink;
  onOpen: (link: OrgShareLink) => void;
  onEdit?: (link: OrgShareLink) => void;
  showsSubject?: boolean;
}

export interface TradeLinksDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface ShareLinkDetailsProps {
  link: OrgShareLink;
}

export interface ShareLinkDetailsFooterProps {
  isRevoking: boolean;
  onRevoke: () => void;
  onEdit?: () => void;
}

export interface ShareLinkEditFooterProps {
  formId: string;
  form: UseFormReturn<MonitorLinkFormValues>;
  onCancel: () => void;
}

export interface ShareLinkBackButtonProps {
  onBack: () => void;
}

export interface ShareLinkEditor {
  form: UseFormReturn<MonitorLinkFormValues>;
  load: (link: OrgShareLink) => void;
  save: (values: MonitorLinkFormValues) => Promise<void>;
}

export interface ShareLinkOptionSwitchProps {
  control: Control<MonitorLinkFormValues>;
  name:
    | "showPrices"
    | "showsStats"
    | "showsScans"
    | "requireGuestContact"
    | "requireGuestAccount"
    | "isPublic";
  label: string;
  description: string;
}

export interface ShareLinkFormProps {
  formId: string;
  form: UseFormReturn<MonitorLinkFormValues>;
  onSubmit: (values: MonitorLinkFormValues) => Promise<void>;
  canHideStats: boolean;
  isEditing?: boolean;
}

export type TradeLinksDialogView =
  | { name: "links" }
  | { name: "link"; guid: string }
  | { name: "edit"; guid: string; returnsTo: "links" | "link" };

export type ShareLinkDialogView = TradeLinksDialogView | { name: "new" };

export interface ShareLinkListProps {
  links: OrgShareLink[];
  label: string;
  onOpen: (link: OrgShareLink) => void;
  onEdit?: (link: OrgShareLink) => void;
  showsSubject?: boolean;
}

export type PublicShareLinkCredentialsState =
  | { status: "checking" | "invalid" | "failed"; retry: () => void }
  | { status: "ready"; subjectGuid: string; token: string; retry: () => void };
