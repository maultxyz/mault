import type { ValueChange } from "@magic-vault/shared";
import type { LIBRARY_COLLECTION_SORTS } from "@/lib/constants/library";
import type { ReactNode } from "react";

export type LibraryView = "collections" | "sets" | "storage" | "trades" | "lookingFor";

export interface LibraryViewTabsProps {
  value: LibraryView;
}

export interface LibraryPageHeaderProps {
  view: LibraryView;
  description: string;
  actions?: ReactNode;
  children?: ReactNode;
}

export type LibraryCollectionSort = (typeof LIBRARY_COLLECTION_SORTS)[number];

export interface CollectionChangeSummary {
  values: number[];
  change: ValueChange | null;
  label: string;
  isLoading: boolean;
}

export interface LibraryPreviewFanProps {
  images: string[];
}

export interface ValueChangeTextProps {
  change: ValueChange;
  caption?: string;
  className?: string;
}

export interface LibraryCollectionSelectionBarProps {
  selectedGuids: string[];
  allSelected: boolean;
  onToggleAll: () => void;
  onFinished: () => void;
}

export interface CollectionValueCardProps {
  collectionGuid: string;
}
