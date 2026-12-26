import type { ReactNode } from "react";

export interface MarketingPageProps {
  banner?: ReactNode;
  belowNav?: ReactNode;
  children: ReactNode;
}

export interface MarketingHeroProps {
  title: ReactNode;
  status?: ReactNode;
  description: string;
  note?: ReactNode;
  children: ReactNode;
}

export interface MarketingSectionProps {
  id?: string;
  heading: string;
  subtitle: string;
  children: ReactNode;
}

export interface MarketingDemoProps {
  title: string;
  children: ReactNode;
}

export interface MarketingClosingPanelProps {
  heading: string;
  subtitle: string;
  children: ReactNode;
}

export interface MarketingFeatureItem {
  title: string;
  description: string;
}

export interface MarketingItemListProps {
  items: readonly MarketingFeatureItem[];
}

export interface MarketingStepListProps extends MarketingItemListProps {
  firstStepAction?: ReactNode;
}
