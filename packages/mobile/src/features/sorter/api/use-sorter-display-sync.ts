import { createSorterDisplayUpdater, sorterDisplayStats } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { useActiveOrgId } from "@/hooks/use-org";
import { SORTER_DISPLAY_CLOCK_TICK_MS } from "@/lib/constants/scanner";

export function useSorterDisplaySync(isRunning: boolean, sessionCount: number) {
  const { canShowDisplayStats, sendDisplayStats } = useSorter();
  const orgId = useActiveOrgId();
  const billing = useQuery(billingQueryOptions(orgId));
  const sendsStats = billing.data?.featureFlags?.sorterStatusDisplay === true && canShowDisplayStats;
  const runningTimeRef = useRef<{ accumulatedMs: number; runningSince: number | null }>({
    accumulatedMs: 0,
    runningSince: null,
  });
  const [clockTick, setClockTick] = useState(0);

  useEffect(() => {
    if (!isRunning) return;
    const runningTime = runningTimeRef.current;
    runningTime.runningSince = Date.now();
    const interval = setInterval(() => setClockTick((tick) => tick + 1), SORTER_DISPLAY_CLOCK_TICK_MS);
    return () => {
      clearInterval(interval);
      if (runningTime.runningSince !== null) runningTime.accumulatedMs += Date.now() - runningTime.runningSince;
      runningTime.runningSince = null;
    };
  }, [isRunning]);

  const updater = useMemo(
    () => (sendsStats ? createSorterDisplayUpdater(sendDisplayStats) : null),
    [sendsStats, sendDisplayStats],
  );

  useEffect(() => () => updater?.forget(), [updater]);

  useEffect(() => {
    const runningTime = runningTimeRef.current;
    const elapsedMs =
      runningTime.accumulatedMs + (runningTime.runningSince === null ? 0 : Date.now() - runningTime.runningSince);
    updater?.update(sorterDisplayStats(sessionCount, elapsedMs));
  }, [updater, sessionCount, isRunning, clockTick]);
}
