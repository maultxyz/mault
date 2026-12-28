import type { ShareLinkKind, ShareLinkPurpose } from "@magic-vault/shared";
export interface ShareTokenSignInput {
  issuer: string;
  linkGuid: string;
  subjectGuid: string;
  orgId: string;
  version: number;
  issuedAt: Date;
  expiresAt: Date;
  showsPrices: boolean;
  showsScans: boolean;
  showsStats?: boolean;
  requiresGuestContact?: boolean;
  requiresGuestAccount?: boolean;
  purpose: ShareLinkPurpose;
}

export interface IssueShareLinkInput {
  orgId: string;
  kind: ShareLinkKind;
  subjectId: number;
  subjectGuid: string;
  subjectVersion: number;
  purpose: ShareLinkPurpose;
  showsPrices: boolean;
  showsScans: boolean;
  showsStats?: boolean;
  requiresGuestContact: boolean;
  requiresGuestAccount: boolean;
  isPublic?: boolean;
  expiresInMinutes: number;
  createdByUserId: string;
  label?: string | null;
  shortDomain?: string | null;
}

export interface IssuedShareLink {
  guid: string;
  token: string;
  shortCode: string;
  shortUrl: string | null;
  isPublic: boolean;
  expiresAt: Date;
}

export interface ShareLinkSigningRow {
  guid: string;
  orgId: string;
  linkKind: string;
  subjectGuid: string;
  subjectVersion: number;
  purpose: string;
  showsPrices: boolean;
  showsScans: boolean;
  showsStats: boolean;
  requiresGuestContact: boolean;
  requiresGuestAccount: boolean;
  issuedAt: Date;
  expiresAt: Date;
}

export type ShareLinkSettings = Pick<
  VerifiedShareToken,
  "showsPrices" | "showsScans" | "showsStats" | "requiresGuestContact" | "requiresGuestAccount"
>;

export type ShareLinkSettingsChange = Partial<
  ShareLinkSettings & { label: string | null; shortDomain: string | null }
>;

export interface ShareLinkSettingSwitches {
  allowsLabels: boolean;
  allowsStatsVisibility: boolean;
  allowsShortDomain: boolean;
}

export interface RevokedShareLink {
  kind: ShareLinkKind;
  subjectGuid: string;
}

export interface VerifiedShareToken {
  subjectGuid: string;
  orgId: string;
  version: number;
  expiresAt: Date;
  issuedAt: Date;
  showsPrices: boolean;
  showsScans: boolean;
  showsStats: boolean;
  requiresGuestContact: boolean;
  requiresGuestAccount: boolean;
  purpose: ShareLinkPurpose;
  linkGuid: string | null;
}

export interface StorageShareLinkClaims {
  locationGuid: string;
  locationId: number;
  orgId: string;
  locationName: string;
  expiresAt: Date;
  showsPrices: boolean;
  showsScans: boolean;
  requiresGuestContact: boolean;
  requiresGuestAccount: boolean;
  purpose: ShareLinkPurpose;
}

export interface CardShareLinkClaims {
  linkGuid: string;
  collectionCardId: number;
  scanId: string;
  collectionId: number;
  cardName: string;
  orgId: string;
  showsPrices: boolean;
}

export interface ShareLinkRequestBody {
  expiresInDays?: number;
  expiresInHours?: number;
  showPrices?: unknown;
  showsScans?: unknown;
  showsStats?: unknown;
  requireGuestContact?: unknown;
  requireGuestAccount?: unknown;
  isPublic?: unknown;
  purpose?: unknown;
  label?: unknown;
  shortDomain?: unknown;
}

export interface ShareLinkRequestedLength {
  days: number;
  hours: number | null;
}

export type RevocableShareTokenSignInput = Pick<
  ShareTokenSignInput,
  "issuer" | "subjectGuid" | "orgId" | "version"
>;

export type VerifiedRevocableShareToken = Pick<
  VerifiedShareToken,
  "subjectGuid" | "orgId" | "version"
>;

export interface ShopCatalogClaims {
  catalogGuid: string;
  catalogId: number;
  orgId: string;
  name: string;
  collectionIds: number[];
  storageLocationIds: number[];
  showsPrices: boolean;
  showsScans: boolean;
  allowsReservations: boolean;
  reservationsRequireAccount: boolean;
  acceptsTradeOffers: boolean;
  isKiosk: boolean;
  reservationHoldDays: number;
  reservationPolicy: string;
  hidesMarketplaceListedCards: boolean;
}

export interface ShareLinkLifetime {
  expiresAt: Date;
}
