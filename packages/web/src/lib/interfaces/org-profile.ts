import type {
  OrgCustomDomain,
  OrgCustomDomainDnsRecord,
  OrgDomainSettings,
  OrgProfileContact,
  OrgProfileFormValues,
  OrgProfileInput,
  OrgProfileLink,
  OrgProfileShopCatalogChoice,
  OrgProfileShowcaseCard,
  PublicCard,
  PublicOrgProfileInfo,
  PublicOrgProfileShopCatalog,
} from "@magic-vault/shared";
import type { Control, UseFormReturn } from "react-hook-form";
import type { PublicCardsSource } from "@/lib/interfaces/public-cards";

export type OrgProfileShowcaseCardsById = Record<string, OrgProfileShowcaseCard>;

export interface OrgProfileDraftForm {
  form: UseFormReturn<OrgProfileFormValues, unknown, OrgProfileInput>;
  control: Control<OrgProfileFormValues, unknown, OrgProfileInput>;
}

export interface OrgProfileEditorSectionProps extends OrgProfileDraftForm {
  disabled: boolean;
}

export interface OrgProfileSwitchSectionProps extends Omit<OrgProfileEditorSectionProps, "form"> {
  name: "isPublished" | "showsPrices";
  heading: string;
  label: string;
  description: string;
}

export interface OrgProfileLinkSectionProps extends OrgProfileEditorSectionProps {
  savedHandle: string | null;
  isSavedPublished: boolean;
  shortUrl: string | null;
}

export interface OrgProfileShopCatalogsSectionProps extends OrgProfileEditorSectionProps {
  choices: OrgProfileShopCatalogChoice[];
}

export interface OrgProfileShowcaseSectionProps extends OrgProfileEditorSectionProps {
  cardsById: OrgProfileShowcaseCardsById;
  onCardsPicked: (cards: OrgProfileShowcaseCard[]) => void;
}

export interface OrgProfileShowcasePickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedScanIds: string[];
  onDone: (scanIds: string[], pickedCards: OrgProfileShowcaseCard[]) => void;
}

export type OrgProfileShowcasePickerBodyProps = Pick<
  OrgProfileShowcasePickerProps,
  "selectedScanIds" | "onDone"
>;

export interface OrgProfileReorderButtonsProps {
  itemLabel: string;
  index: number;
  count: number;
  disabled: boolean;
  onMove: (fromIndex: number, toIndex: number) => void;
  onRemove: () => void;
}

export interface PublicOrgProfileLinkGroups {
  socialLinks: OrgProfileLink[];
  buttonLinks: OrgProfileLink[];
}

export interface PublicOrgProfileLinksProps {
  links: OrgProfileLink[];
}

export interface PublicOrgProfileContactProps {
  contact: OrgProfileContact;
  className?: string;
}

export interface PublicOrgProfileSocialLinksProps extends PublicOrgProfileLinksProps {
  className?: string;
}

export interface PublicOrgProfileShowcaseSkeletonProps {
  cardCount?: number;
}

export interface PublicOrgProfileShowcaseTileProps {
  entry: PublicCard;
  onOpen: (scanId: string) => void;
}

export interface PublicOrgProfileShareButtonProps {
  title: string;
}

export interface PublicOrgProfileShopCatalogsProps {
  catalogs: PublicOrgProfileShopCatalog[];
}

export interface PublicOrgProfileLogoProps {
  info: PublicOrgProfileInfo;
}

export interface ProfileIdentityBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ProfileIdentityLayout {
  logo: ProfileIdentityBox;
  name: ProfileIdentityBox;
  slot: ProfileIdentityBox;
  barHeight: number;
}

export interface ProfileIdentityPlacement {
  x: number;
  y: number;
  scale: number;
}

export interface ProfileIdentityFrame {
  logo: ProfileIdentityPlacement;
  name: ProfileIdentityPlacement;
}

export interface PublicOrgProfileViewProps {
  source: PublicCardsSource;
  info: PublicOrgProfileInfo;
}

export interface OrgProfilePageContentProps {
  handle: string;
}

export interface OrgProfileDomainsSectionProps {
  domains: OrgDomainSettings;
}

export interface OrgProfileDomainCatalogPickerProps {
  domains: OrgDomainSettings;
}

export interface OrgProfileSubdomainEditorProps {
  domains: OrgDomainSettings;
}

export interface OrgProfileDomainUrlRowProps {
  url: string;
  showsActions: boolean;
}

export interface OrgProfileCustomDomainDetailsProps {
  customDomain: OrgCustomDomain;
  canEdit: boolean;
  onCheck: (guid: string) => void;
  isChecking: boolean;
  onRemove: (guid: string) => Promise<boolean>;
  isRemoving: boolean;
}

export interface OrgProfileDnsRecordsProps {
  hostname: string;
  records: OrgCustomDomainDnsRecord[];
}

export interface OrgProfileCopyValueProps {
  copyLabel: string;
  value: string;
}

export interface OrgStorefrontAppRedirectProps {
  origin?: string | null;
  pathname?: string;
}

export interface OrgStorefrontComingSoonProps {
  name: string;
}
