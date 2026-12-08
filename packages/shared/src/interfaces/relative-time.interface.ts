export type RelativeTimeUnit = "justNow" | "minutes" | "hours" | "days" | "weeks" | "date";

export interface RelativeTime {
  unit: RelativeTimeUnit;
  count: number;
}
