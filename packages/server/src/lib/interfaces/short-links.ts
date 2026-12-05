export interface StorageLabelShortTargetRow {
  guid: string;
  orgId: string;
  labelShortCode: string;
}

export interface ShopCatalogShortTargetRow {
  guid: string;
  orgId: string;
  isPublic: boolean;
  shareLinkVersion: number;
  shortCode: string;
}

export interface StorageLocationLinkRow {
  guid: string | null;
  labelShortCode: string | null;
}
