import type {
  CardFilters,
  FieldMeta,
  OrgPricing,
  SetCardFacets,
  SetCardPlace,
  SetCompletionCard,
} from "@magic-vault/shared";

export interface SetCompletionScope {
  collectionId: number;
  includesAllCollections: boolean;
  orgId: string;
  gameKey: string;
  lang: string;
  pricing: OrgPricing;
  fieldDefinitions: FieldMeta[];
}

export interface SetCardFilterParts {
  catalog: CardFilters;
  copies: CardFilters;
  price: Pick<CardFilters, "minPrice" | "maxPrice">;
  hasCatalogFilters: boolean;
  hasCopyFilters: boolean;
  hasPriceFilter: boolean;
}

export interface SetCopies {
  facets: Omit<SetCardFacets, "rarities" | "colors">;
  matchingKeys: Set<string>;
}

export interface CatalogSetCard extends Omit<SetCompletionCard, "copies" | "places" | "marketPrice"> {
  key: string;
  colorIdentity: string[];
}

export interface CatalogSetCards {
  code: string;
  name: string;
  cards: CatalogSetCard[];
}

export type SetCardPlacesByKey = Map<string, SetCardPlace[]>;
