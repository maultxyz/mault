import { DEFAULT_DAILY_JOBS_HOUR } from "./constants/daily-jobs";

export function dailyJobsHour(configured: string | undefined): number {
  const hour = Number(configured?.trim() || DEFAULT_DAILY_JOBS_HOUR);
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    throw new Error(`The daily jobs hour must be a whole number from 0 to 23, got "${configured}".`);
  }
  return hour;
}

export function millisecondsUntilNextDailyRun(now: Date, hour: number): number {
  const next = new Date(now);
  next.setHours(hour, 0, 0, 0);
  if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1);
  return next.getTime() - now.getTime();
}
