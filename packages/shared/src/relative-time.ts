import {
  RELATIVE_TIME_DAY_MS,
  RELATIVE_TIME_HOUR_MS,
  RELATIVE_TIME_MAX_WEEKS,
  RELATIVE_TIME_MINUTE_MS,
  RELATIVE_TIME_WEEK_MS,
} from "./constants/relative-time.constant";
import type { RelativeTime } from "./interfaces/relative-time.interface";

export function relativeTimeSince(time: Date | string | number, now: number = Date.now()): RelativeTime {
  const elapsed = Math.max(0, now - new Date(time).getTime());
  if (elapsed < RELATIVE_TIME_MINUTE_MS) return { unit: "justNow", count: 0 };
  if (elapsed < RELATIVE_TIME_HOUR_MS) return { unit: "minutes", count: Math.floor(elapsed / RELATIVE_TIME_MINUTE_MS) };
  if (elapsed < RELATIVE_TIME_DAY_MS) return { unit: "hours", count: Math.floor(elapsed / RELATIVE_TIME_HOUR_MS) };
  if (elapsed < RELATIVE_TIME_WEEK_MS) return { unit: "days", count: Math.floor(elapsed / RELATIVE_TIME_DAY_MS) };
  const weeks = Math.floor(elapsed / RELATIVE_TIME_WEEK_MS);
  return weeks <= RELATIVE_TIME_MAX_WEEKS ? { unit: "weeks", count: weeks } : { unit: "date", count: 0 };
}
