import { monitorEventLoopDelay, performance } from "node:perf_hooks";
import type { Pool, PoolClient } from "pg";
import {
  appBootstrapPool,
  backgroundLoadPool,
  backgroundWorkPool,
  pool,
  singleStatementPool,
  storedSnapshotPool,
} from "../db";
import { cardMatchSearchWaits, waitingCardMatchSearchCount } from "./card-match-search-pool";
import {
  EVENT_LOOP_DELAY_LOGGED_WHILE_IDLE_MS,
  EVENT_LOOP_DELAY_RESOLUTION_MS,
  SERVER_LOAD_LOG_INTERVAL_MS,
} from "./constants/server-load";
import type { MeasuredPool, PoolConnectCallback, WaitSummary } from "./interfaces/server-load";
import { openStreamCount } from "./stream-connections";
import { createWaitRecorder } from "./wait-recorder";

export function measurePoolWaits(name: string, measuredPool: Pool): MeasuredPool {
  const waits = createWaitRecorder();
  const connect = measuredPool.connect.bind(measuredPool) as {
    (): Promise<PoolClient>;
    (callback: PoolConnectCallback): void;
  };
  const measuredConnect = (callback?: PoolConnectCallback): Promise<PoolClient> | void => {
    const startedAt = performance.now();
    const finish = (error: unknown) => {
      waits.recordWait(performance.now() - startedAt);
      if (error) waits.recordFailure();
    };
    if (callback) {
      return connect((error, client, release) => {
        finish(error);
        callback(error, client, release);
      });
    }
    return connect().then(
      (client) => {
        finish(null);
        return client;
      },
      (error: unknown) => {
        finish(error);
        throw error;
      },
    );
  };
  measuredPool.connect = measuredConnect as Pool["connect"];
  return { name, pool: measuredPool, waits };
}

function waitText({ failedCount, p95Ms, maxMs }: WaitSummary): string {
  return `waitP95=${p95Ms}ms waitMax=${maxMs}ms failed=${failedCount}`;
}

export function startServerLoadLog(): void {
  const measuredPools = [
    measurePoolWaits("main", pool),
    measurePoolWaits("singleStatement", singleStatementPool),
    measurePoolWaits("appBootstrap", appBootstrapPool),
    measurePoolWaits("backgroundWork", backgroundWorkPool),
    measurePoolWaits("backgroundLoad", backgroundLoadPool),
    measurePoolWaits("storedSnapshot", storedSnapshotPool),
  ];
  const eventLoopDelay = monitorEventLoopDelay({ resolution: EVENT_LOOP_DELAY_RESOLUTION_MS });
  eventLoopDelay.enable();
  let previousUtilization = performance.eventLoopUtilization();

  const delayMs = (nanoseconds: number) =>
    Math.max(0, Math.round(nanoseconds / 1e6) - EVENT_LOOP_DELAY_RESOLUTION_MS);

  setInterval(() => {
    const utilization = performance.eventLoopUtilization();
    const busyPercent = Math.round(
      performance.eventLoopUtilization(utilization, previousUtilization).utilization * 100,
    );
    previousUtilization = utilization;
    const delayP99Ms = delayMs(eventLoopDelay.percentile(99));
    const delayMaxMs = delayMs(eventLoopDelay.max);
    eventLoopDelay.reset();

    const poolTexts = measuredPools.flatMap(({ name, pool: measuredPool, waits }) => {
      const summary = waits.takeSummary();
      if (summary.count === 0) return [];
      const usedCount = measuredPool.totalCount - measuredPool.idleCount;
      return [
        `db.${name} inUse=${usedCount}/${measuredPool.options.max} waiting=${measuredPool.waitingCount} connects=${summary.count} ${waitText(summary)}`,
      ];
    });
    const searches = cardMatchSearchWaits.takeSummary();
    const searchTexts =
      searches.count + searches.failedCount === 0
        ? []
        : [`cardSearch waiting=${waitingCardMatchSearchCount()} searches=${searches.count} ${waitText(searches)}`];
    const isIdle = poolTexts.length + searchTexts.length === 0;
    if (isIdle && delayMaxMs < EVENT_LOOP_DELAY_LOGGED_WHILE_IDLE_MS) return;
    console.log(
      [
        `[load] eventLoop busy=${busyPercent}% delayP99=${delayP99Ms}ms delayMax=${delayMaxMs}ms`,
        `streams=${openStreamCount()}`,
        ...poolTexts,
        ...searchTexts,
      ].join(" | "),
    );
  }, SERVER_LOAD_LOG_INTERVAL_MS).unref();
}
