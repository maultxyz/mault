import type { CardFilters } from "./collection-cards.interface";
import type { Collection } from "./collections.interface";
import type { PublicCardFacets } from "./public-cards.interface";
import type { PagedList } from "./result.interface";
import type {
  SET_CARD_OWNERSHIPS,
  SET_CARD_SORTS,
  SET_COMPLETION_GOALS,
  SET_COMPLETION_SORTS,
  SET_COMPLETION_STATUSES,
} from "../constants/set-completion.constant";

export type SetCompletionStatus = (typeof SET_COMPLETION_STATUSES)[number];
export type SetCompletionGoal = (typeof SET_COMPLETION_GOALS)[number];
export type SetCompletionSort = (typeof SET_COMPLETION_SORTS)[number];
export type SetCardOwnership = (typeof SET_CARD_OWNERSHIPS)[number];
export type SetCardSort = (typeof SET_CARD_SORTS)[number];

export interface SetCardIdentity {
  id?: string | null;
  set?: string | null;
  collectorNumber?: string | null;
  name?: string | null;
}

export interface SetCompletionSummary {
  code: string;
  name: string;
  cardCount: number;
  ownedCount: number;
}

export interface SetCardPlace {
  kind: "collection" | "storage";
  guid: string;
  name: string;
  copies: number;
}

export interface SetCompletionScopeOption {
  value: string;
  collection: Collection;
  includesAllCollections: boolean;
}

export interface SetCompletionScopePicker {
  games: SetCompletionScopeOption[];
  selectedGame: SetCompletionScopeOption | undefined;
  scopes: SetCompletionScopeOption[];
}

export interface SetCompletionCard {
  cardId: string;
  name: string;
  collectorNumber: string;
  rarity: string;
  imageSmall: string | null;
  marketPrice: number | null;
  copies: number;
  places: SetCardPlace[];
}

export type SetCardFacets = Omit<PublicCardFacets, "sets">;

export interface SetCompletionListQuery {
  search: string;
  status: SetCompletionStatus;
  sort: SetCompletionSort;
  goal: SetCompletionGoal;
}

export interface SetCompletionCardQuery {
  search: string;
  ownership: SetCardOwnership;
  sort: SetCardSort;
  goal: SetCompletionGoal;
}

export interface SetCompletionTotals {
  setCount: number;
  startedCount: number;
  completeCount: number;
  cardCount: number;
  ownedCardCount: number;
}

export interface SetCompletionListItem extends SetCompletionSummary {
  previewImages: string[];
}

export interface SetCompletionPage extends PagedList<SetCompletionListItem> {
  totals: SetCompletionTotals;
  playsetSize: number | null;
}

export interface SetRarityCompletion {
  rarity: string;
  cardCount: number;
  ownedCount: number;
  missingPrice: number;
}

export interface SetCardStats {
  cardCount: number;
  ownedCount: number;
  missingCount: number;
  extraCopyCount: number;
  percent: number;
  copiesPerCard: number;
  ownedPrice: number;
  missingPrice: number | null;
  totalPrice: number;
  unpricedMissingCount: number;
  mostValuableMissing: SetCompletionCard[];
  rarities: SetRarityCompletion[];
}

export interface SetCardsPage extends PagedList<SetCompletionCard> {
  code: string;
  name: string;
  facets: SetCardFacets;
  stats: SetCardStats;
  playsetSize: number | null;
}

export interface SetCardsRequest extends SetCompletionCardQuery {
  filters: CardFilters;
  page: number;
  pageSize: number;
}
