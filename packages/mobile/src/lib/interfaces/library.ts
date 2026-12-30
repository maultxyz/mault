import type { ValueChange } from "@magic-vault/shared";
import type { ReactNode } from "react";
import type { LIBRARY_COLLECTION_SORTS, LIBRARY_VIEWS } from "@/lib/constants/library";

export type LibraryView = (typeof LIBRARY_VIEWS)[number];

export interface LibraryViewProps {
  title: string;
  viewSwitcher: ReactNode;
  selectedGuid?: string | null;
  onSelectGuid?: (guid: string) => void;
}

export type LibrarySplitViewKind = "collections" | "storage";

export interface LibrarySplitViewProps {
  view: LibrarySplitViewKind;
  title: string;
  viewSwitcher: ReactNode;
}

export interface LibrarySelectableRowProps {
  isSelected: boolean;
  children: ReactNode;
}


export type LibraryCollectionSort = (typeof LIBRARY_COLLECTION_SORTS)[number];

export interface CollectionPreviewFanProps {
  imageUrls: string[];
}

export interface ValueChangeLineProps {
  change: ValueChange;
  caption?: string;
  size?: "xs" | "sm";
}

export interface LibrarySummaryProps {
  totalValue: string | null;
  change: ValueChange | null;
  changeCaption: string;
  cardCount: number | null;
  scansToday: number | null;
  reviewCount: number;
  isLoading: boolean;
  onOpenReview: () => void;
}
