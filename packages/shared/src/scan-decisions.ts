import {
  CONSECUTIVE_UNMATCHED_SCANS_BEFORE_PAUSE,
  CONSENSUS_RETRY_BUDGET,
} from "./constants/scanner.constant";
import type { BinRoute } from "./interfaces/bin-routes.interface";
import type { UnmatchedReason } from "./interfaces/scanner.interface";

export function routeForBin(binNumber: number, routes: BinRoute[]): BinRoute {
  const found = routes.find((route) => route.binNumber === binNumber);
  if (found) return found;
  const lastModule = Math.max(1, ...routes.map((route) => route.module));
  return { binNumber, module: lastModule, direction: "bottom" };
}

export function consecutiveUnmatchedScansAfter(
  previousCount: number,
  wasMatched: boolean,
): number {
  return wasMatched ? 0 : previousCount + 1;
}

export function pausesForConsecutiveUnmatchedScans(count: number): boolean {
  return count >= CONSECUTIVE_UNMATCHED_SCANS_BEFORE_PAUSE;
}

export function consensusAttemptLimit(matchesNeeded: number): number {
  return matchesNeeded + CONSENSUS_RETRY_BUDGET;
}

export function consensusMissReason(
  anyAttemptMatched: boolean,
  fallback: UnmatchedReason | null | undefined,
): UnmatchedReason {
  if (anyAttemptMatched) return "no_consensus";
  return fallback ?? "too_far";
}
