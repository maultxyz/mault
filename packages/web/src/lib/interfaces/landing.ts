import type { Icon } from "@tabler/icons-react";
import type { ComponentType, ReactNode } from "react";

export interface DemoCard {
  id: string;
  name: string;
  image: string;
  rarity: "common" | "uncommon" | "rare" | "mythic";
  color: "white" | "blue" | "black" | "red" | "green" | "colorless";
  price: number;
}

export interface DemoSortPile {
  key: string;
  shortLabel?: string;
  holdsCard: (card: DemoCard) => boolean;
}

export interface DemoSortGoal {
  key: "value" | "color" | "rarity";
  piles: readonly DemoSortPile[];
}

export interface DemoStorageBox {
  key: string;
  cardCount: number;
}

export interface DemoDeckCard {
  cardId: string;
  boxKey?: string;
  position?: number;
}

export interface DemoDeck {
  key: string;
  cards: readonly DemoDeckCard[];
}

export interface DemoTradeSideProps {
  label: string;
  cardIds: readonly string[];
  selectedCardIds: ReadonlySet<string>;
  onToggle: (cardId: string) => void;
}

export type LandingFeatureSpotlightLayout = "wide" | "half";

export interface LandingFeatureSpotlight {
  key: string;
  demo: ComponentType;
  layout: LandingFeatureSpotlightLayout;
  isNew?: boolean;
}

export interface FeatureSpotlightPanelProps {
  spotlight: LandingFeatureSpotlight;
}

export interface FeatureSpotlightStageProps {
  children: ReactNode;
}

export interface DraggableMarqueeOptions {
  secondsPerLoop: number;
  isPaused: boolean;
  isEnabled: boolean;
}

export interface MarqueeDrag {
  pointerId: number;
  startX: number;
  startOffset: number;
}

export interface LandingStatRowItem {
  key: string;
  label: string;
  value: string;
}

export interface LandingStatRowProps {
  stats: readonly LandingStatRowItem[];
}

export interface LandingAnnouncementProps {
  icon: Icon;
  title: string;
  children: ReactNode;
}
