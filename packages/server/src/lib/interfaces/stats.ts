import type {
  CardStatsAggregate,
  OrgOverviewCard,
  StatsCollectionRow,
  StatsGameRow,
  StatsPriceBucket,
  StatsRange,
  StatsReport,
  StatsScope,
  StatsTotals,
} from "@magic-vault/shared";

export interface StatsTopCardRow extends OrgOverviewCard {
  gameKey: string | null;
  cardLang: string;
}

export type StatsFigureByRange = Record<StatsRange, number>;

export interface StatsFiguresByRange {
  scansInRange: StatsFigureByRange;
  valueAddedInRange: StatsFigureByRange;
}

export interface StatsSnapshotTotals
  extends Omit<StatsTotals, "collectionCount" | keyof StatsFiguresByRange>,
    StatsFiguresByRange {}

export interface StatsSnapshotCollectionRow
  extends Omit<StatsCollectionRow, keyof StatsFiguresByRange>,
    StatsFiguresByRange {}

export interface StatsDailyActivity {
  day: string;
  count: number;
  value: number;
}

export interface StatsReportSnapshotRow {
  totals: StatsSnapshotTotals;
  daily_activity: StatsDailyActivity[];
  price_buckets: Omit<StatsPriceBucket, "min" | "max">[];
  top_cards: StatsTopCardRow[];
  collections: StatsSnapshotCollectionRow[];
  games: StatsGameRow[];
}

export interface StatsReportSnapshot {
  scope: StatsScope;
  day: string;
  currency: string;
  totals: StatsSnapshotTotals;
  dailyActivity: StatsDailyActivity[];
  priceBuckets: StatsPriceBucket[];
  topCards: OrgOverviewCard[];
  collections: StatsSnapshotCollectionRow[];
  games: StatsGameRow[];
  breakdown: CardStatsAggregate | null;
}

export interface LoadedStatsReport {
  report: StatsReport;
  currency: string;
}
