import type { PlayingCard } from "./card.interface";

export interface OrgOverviewCard {
  scanId: string;
  collectionGuid: string;
  collectionName: string;
  card: PlayingCard;
  isFoil: boolean;
  price: number | null;
  priceChangeSinceScan: number | null;
  priceChangeInLatestUpdate?: number | null;
  scannedAt: string;
}

export interface OrgOverviewDay {
  date: string;
  count: number;
}

export interface OrgOverview {
  collectionCount: number;
  cardCount: number;
  totalValue: number;
  scansToday: number;
  scansThisWeek: number;
  scansByDay: OrgOverviewDay[];
  scanCalendar?: OrgOverviewDay[];
  collectionValues: Record<string, number>;
  topCards: OrgOverviewCard[];
  recentCards: OrgOverviewCard[];
  isRefreshing?: boolean;
  isValuePending?: boolean;
}

export interface ScanCalendarCell {
  date: string;
  count: number;
  level: number;
}

export interface ScanCalendarMonthLabel {
  weekIndex: number;
  date: string;
}

export interface ScanCalendar {
  weeks: (ScanCalendarCell | null)[][];
  monthLabels: ScanCalendarMonthLabel[];
  totalScans: number;
  busiestDay: ScanCalendarCell | null;
}

export interface ScanCalendarPosition {
  weekIndex: number;
  weekday: number;
}
