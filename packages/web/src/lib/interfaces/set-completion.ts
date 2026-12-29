import type {
  CardFilters,
  Game,
  SetCardFacets,
  SetCardsPage,
  SetCardStats,
  SetCardOwnership,
  SetCardPlace,
  SetCompletionCard,
  SetCompletionGoal,
  SetCompletionScopeOption,
  SetCompletionListItem,
  SetRarityCompletion,
} from "@magic-vault/shared";
import type { CardFilterPanelProps } from "@/lib/interfaces/cards";
import type { CatalogCardLocationState } from "@/lib/interfaces/search";
import type { ReactNode } from "react";

export interface SetCompletionListProps {
  scope: string;
  collectionSelect?: ReactNode;
}

export interface SetCompletionItemProps {
  goal: SetCompletionGoal;
  set: SetCompletionListItem;
  scope: string;
}

export interface SetCardsViewProps {
  scope: string;
  setCode: string;
  game: Game;
  showsCollectionPlaces: boolean;
}

export interface SetCardsStatsProps {
  stats: SetCardStats;
  gameKey: string;
  cardLink: (cardId: string) => { to: string; state: unknown };
  onShowMissing: (rarity?: string) => void;
}

export interface SetRarityProgressProps {
  completion: SetRarityCompletion;
  gameKey: string;
  onShowMissing: (rarity?: string) => void;
}

export interface SetCardsBrowserProps {
  set: SetCardsPage;
  game: Game;
  showsCollectionPlaces: boolean;
  isLoadingPage: boolean;
  onPageIntent: (page: number) => void;
}

export interface SetCompletionFilterButtonProps {
  activeFilterCount: number;
  onClear: () => void;
  children: ReactNode;
}

export interface SetCardFilterPanelOptions {
  facets: SetCardFacets;
  game: Game;
  filters: CardFilters;
  onFiltersChange: (filters: CardFilters) => void;
}

export interface SetCardOwnershipFilterProps {
  copiesPerCard: number;
  ownership: SetCardOwnership;
  onOwnershipChange: (ownership: SetCardOwnership) => void;
}

export interface SetCardFiltersProps extends SetCardOwnershipFilterProps {
  panelProps: CardFilterPanelProps;
  activeFilterCount: number;
  onClear: () => void;
}

export interface SetCardPlacesProps {
  places: SetCardPlace[];
}

export interface SetCardLocationState {
  isOpenedFromSet?: boolean;
  setListPath?: string;
}

export interface SetCardDetailOverlayProps {
  card: { cardId: string; name: string } | null;
  gameKey: string;
  onClose: () => void;
}

export interface SetCardDetailContentProps {
  cardId: string;
  gameKey: string;
  onClose: () => void;
}

export interface SetCompletionGoalSelectProps {
  playsetSize: number | null;
}

export interface SetCardTileProps {
  copiesPerCard: number;
  card: SetCompletionCard;
  setCode: string;
  setName: string;
  showsCollectionPlaces: boolean;
  linkTo: string;
  linkState: CatalogCardLocationState | SetCardLocationState;
}

export interface SetCompletionCollectionSelectProps {
  options: SetCompletionScopeOption[];
  selected: SetCompletionScopeOption;
  onSelect: (scope: string) => void;
}

export interface SetCompletionFilterSelectProps {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}

export interface SetCompletionToolbarProps {
  search: string;
  searchLabel: string;
  onSearchChange: (search: string) => void;
  children: ReactNode;
}
