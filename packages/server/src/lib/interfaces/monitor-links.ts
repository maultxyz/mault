import type { ShareLinkPurpose } from "@magic-vault/shared";
export interface MonitorLinkClaims {
  collectionGuid: string;
  linkGuid: string | null;
  collectionId: number;
  orgId: string;
  collectionName: string;
  expiresAt: Date;
  showsPrices: boolean;
  showsScans: boolean;
  showsStats: boolean;
  requiresGuestContact: boolean;
  requiresGuestAccount: boolean;
  purpose: ShareLinkPurpose;
}
