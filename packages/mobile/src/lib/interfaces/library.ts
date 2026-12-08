import type { ValueChange } from "@magic-vault/shared";
import type { ReactNode } from "react";
import type { LIBRARY_COLLECTION_SORTS, LIBRARY_VALUE_MODES, LIBRARY_VIEWS } from "@/lib/constants/library";

export type LibraryView = (typeof LIBRARY_VIEWS)[number];

export interface LibraryViewProps {
  title: string;
  viewSwitcher: ReactNode;
}

export type LibraryValueMode = (typeof LIBRARY_VALUE_MODES)[number];

export interface CollectionChangeTrendProps {
  values: number[];
  baseline: number | null;
  change: ValueChange | null;
  noChangeLabel: string;
}

export type LibraryCollectionSort = (typeof LIBRARY_COLLECTION_SORTS)[number];

export interface CollectionPreviewFanProps {
  imageUrls: string[];
}

export interface CollectionValueWithChangeProps {
  value: string | null;
  change: ValueChange | null;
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
