import type { RestoredCard } from "./removed-cards";

export type ReopenIntakeResult =
  | { status: "failed"; message: string }
  | { status: "reopened"; restoredCardCount: number; restoredCards: RestoredCard[] };
