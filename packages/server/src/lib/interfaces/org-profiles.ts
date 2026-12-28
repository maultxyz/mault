import type { OrgEvent, OrgProfileContact, OrgProfileLink, PublicOrgProfileShopCatalog } from "@magic-vault/shared";
import type { orgProfiles } from "../../db/schema";

export type OrgProfileRow = typeof orgProfiles.$inferSelect;

export interface OrgProfileShowcaseRows {
  collectionCardIds: number[];
  collectionIds: number[];
}

export interface PublishedOrgProfile extends OrgProfileShowcaseRows {
  orgId: string;
  handle: string;
  displayName: string;
  bio: string;
  contact: OrgProfileContact | null;
  links: OrgProfileLink[];
  showsPrices: boolean;
  shopCatalogs: PublicOrgProfileShopCatalog[];
  events: OrgEvent[];
}

export interface OrgProfileShortLinkChange {
  previous: Pick<OrgProfileRow, "handle" | "isPublished"> | null;
  next: Pick<OrgProfileRow, "handle" | "isPublished" | "orgId">;
}

export interface OrgProfileScopeSource extends OrgProfileShowcaseRows {
  orgId: string;
  handle: string;
  showsPrices: boolean;
}
