import type { PublicCardFacets, PublicCardFilters, PublicCardSort } from "@magic-vault/shared";
import type { ShareLinkKind, ShareLinkPurpose, ShortLinkDomainUse } from "@magic-vault/shared";
import type { OrgShareLink } from "@magic-vault/shared";
export type { ShareLinkKind };


export interface ShareLinkCreateOptions {
  expiresInDays: number;
  expiresInHours: number;
  showPrices: boolean;
  purpose: ShareLinkPurpose;
  requireGuestContact: boolean;
  requireGuestAccount: boolean;
  showsScans: boolean;
  showsStats?: boolean;
  isPublic: boolean;
  label: string;
  shortDomain?: string;
}

export interface ShortLinkDomainFieldProps {
  use: ShortLinkDomainUse;
  value: string | null;
  onChange: (shortLinkBaseUrl: string) => void;
}

export interface ShareLinkQrProps {
  url: string;
}

export interface ShareLinkDetailPillsProps {
  link: OrgShareLink;
}

export interface ShareLinkEditableOptions {
  label: string;
  showsPrices: boolean;
  showsScans: boolean;
  showsStats: boolean;
  requiresGuestContact: boolean;
  requiresGuestAccount: boolean;
  shortDomain: string | null;
}

export interface ShareLinkOptionSwitchesProps {
  kind: ShareLinkKind;
  purpose: ShareLinkPurpose;
  options: ShareLinkEditableOptions;
  onChange: (change: Partial<ShareLinkEditableOptions>) => void;
}

export interface ShareLinkLabelFieldProps {
  value: string;
  onChange: (label: string) => void;
}

export interface EditShareLinkFormProps {
  link: OrgShareLink;
  onClose: () => void;
}

export interface ExistingShareLinkProps {
  linkGuid: string;
  subjectGuid: string;
  onEdit: (link: OrgShareLink) => void;
  onClose: () => void;
}

export interface CollectionShareLinksSheetProps {
  collectionGuid: string | null;
  links: OrgShareLink[];
  onClose: () => void;
}

export interface ShareLinkListProps {
  links: OrgShareLink[];
  onSelect: (link: OrgShareLink) => void;
  onRevoke: (link: OrgShareLink) => void;
  showsSubject?: boolean;
}

export interface SharedCardLinksProps {
  collectionGuid: string;
}

export type ShareLinkSheetTab = "links" | "cards";

export type ShareLinkSheetView = { name: "links" } | { name: "new" } | { name: "link"; linkGuid: string } | { name: "edit"; link: OrgShareLink };

export interface NewShareLinkFormProps {
  kind: ShareLinkKind;
  subjectGuid: string;
  initialPurpose?: ShareLinkPurpose;
  onCreated: (createdLinkGuid: string | null) => void;
  onBack: () => void;
}

export interface SubjectShareLinksProps {
  kind: ShareLinkKind;
  subjectGuid: string;
  onSelect: (linkGuid: string) => void;
  onNew: () => void;
  showsCreatedInListNotice: boolean;
}

export interface SharedLinkFilterSheetProps {
  visible: boolean;
  gameKey: string | null;
  facets: PublicCardFacets | undefined;
  showsPrices: boolean;
  sort: PublicCardSort;
  filters: PublicCardFilters;
  onSortChange: (sort: PublicCardSort) => void;
  onFiltersChange: (filters: PublicCardFilters) => void;
  onClose: () => void;
}

export interface TradeLinkCardsQueryOptions {
  sort?: PublicCardSort;
  filters?: PublicCardFilters;
  gameKey?: string | null;
}
