import type { CatalogGame, GlobalSearchSectionKey } from "@magic-vault/shared";
import type { ComponentType, ReactNode } from "react";

export type { CatalogCardResult } from "@magic-vault/shared";

export type { AddCatalogCardInput } from "@magic-vault/shared";

export interface GlobalSearchGameBadgesProps {
  label: string;
  allGamesLabel: string;
  games: CatalogGame[];
  selectedGameKey: string | null;
  onSelect: (gameKey: string | null) => void;
}

export interface GlobalSearchShowMoreItemProps {
  value: string;
  label: string;
  isLoading: boolean;
  onSelect: () => void;
}

export interface GlobalSearchState {
  isOpen: boolean;
  initialQuery: string;
  selectedGameKey: string | null | undefined;
  collapsedSections: GlobalSearchSectionKey[];
}

export interface GlobalSearchResultItemProps {
  value: string;
  title: string;
  titleAccessory?: ReactNode;
  subtitle?: string | null;
  leading: ReactNode;
  onSelect: () => void;
}

export interface GlobalSearchLoadingGroupProps {
  heading: string;
}

export interface GlobalSearchLoadingRowProps {
  label: string;
}

export interface SearchResultIconProps {
  icon: ComponentType<{ className?: string }>;
}

export interface GlobalSearchEntryProps {
  className?: string;
}

export interface CatalogCardSearchButtonProps {
  query: string;
  compact?: boolean;
}

export interface GlobalSearchSectionHeadingProps {
  id: string;
  label: string;
  isCollapsed: boolean;
  onToggle: () => void;
}
