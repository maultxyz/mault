import type { SetCardStats, SetCompletionGoal, SetCompletionListItem } from "@magic-vault/shared";
import type { OptionItem } from "@/lib/interfaces/ui";

export interface SetCompletionRowProps {
  set: SetCompletionListItem;
  onPress: (setCode: string) => void;
}

export interface SetCompletionSortChoice {
  title: string;
  defaultValue: string;
  value: string;
  options: OptionItem[];
  onChange: (value: string) => void;
}

export interface SetCompletionFilterBarProps {
  search: string;
  searchLabel: string;
  onSearchChange: (search: string) => void;
  activeFilterCount: number;
  onOpenFilters: () => void;
  sort: SetCompletionSortChoice;
  playsetSize: number | null | undefined;
  goal: SetCompletionGoal;
  onGoalChange: (goal: SetCompletionGoal) => void;
}

export interface SetCardStatsPanelProps {
  stats: SetCardStats;
  gameKey: string | undefined;
  onShowMissing: (rarity?: string) => void;
  onOpenCard: (cardId: string) => void;
}
