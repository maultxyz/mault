import type { PUBLIC_BROWSE_VIEWS } from "@/lib/constants/looking-for-list";
import type { LookingForCard, LookingForListFormValues, TradeOffer } from "@magic-vault/shared";
import type { Control } from "react-hook-form";

export interface PublicLookingForSource {
  path: string;
  params: Record<string, string>;
}

export interface PublicLookingForPanelProps {
  cards: LookingForCard[];
}

export interface LookingForOfferSuggestionsProps {
  source: PublicLookingForSource;
  offeredCards: LookingForCard[];
  canAddMore: boolean;
  onAdd: (card: LookingForCard) => void;
}

export interface LookingForListSectionProps {
  control: Control<LookingForListFormValues>;
  disabled: boolean;
  canEdit: boolean;
}

export interface LookingForCardSearchProps {
  selectedCards: LookingForCard[];
  disabled: boolean;
  onAdd: (card: LookingForCard) => void;
}

export type PublicBrowseView = (typeof PUBLIC_BROWSE_VIEWS)[number];

export interface TradeLookingForUpdateProps {
  offer: TradeOffer;
}
