export const DAILY_JOBS_HOUR_ENV = "MAULT_DAILY_JOBS_HOUR";

export const DEFAULT_DAILY_JOBS_HOUR = 4;

export const DAILY_JOB_SCRIPTS = [
  { name: "import-card-catalogs", args: ["--update"] },
  { name: "sync-prices", args: [] },
] as const;
