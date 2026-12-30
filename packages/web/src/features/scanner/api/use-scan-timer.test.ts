import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useScanTimer } from "@/features/scanner/api/use-scan-timer";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(0);
});

afterEach(() => {
  vi.useRealTimers();
});

it("counts pauses in the since-start time but not in the active time", () => {
  const { result, rerender } = renderHook(
    ({ isRunning, resetSignal }) => useScanTimer(isRunning, resetSignal),
    { initialProps: { isRunning: true, resetSignal: 0 } },
  );
  act(() => vi.advanceTimersByTime(60_000));
  rerender({ isRunning: false, resetSignal: 0 });
  act(() => vi.advanceTimersByTime(30_000));
  rerender({ isRunning: true, resetSignal: 0 });
  act(() => vi.advanceTimersByTime(30_000));

  expect(result.current.store.getSnapshot()).toBe(90_000);
  expect(result.current.store.getSinceStartMs(Date.now())).toBe(120_000);

  rerender({ isRunning: false, resetSignal: 0 });
  act(() => vi.advanceTimersByTime(60_000));
  expect(result.current.store.getSinceStartMs(Date.now())).toBe(120_000);
});

it("restarts the since-start time on reset", () => {
  const { result, rerender } = renderHook(
    ({ isRunning, resetSignal }) => useScanTimer(isRunning, resetSignal),
    { initialProps: { isRunning: true, resetSignal: 0 } },
  );
  act(() => vi.advanceTimersByTime(60_000));
  rerender({ isRunning: true, resetSignal: 1 });
  act(() => vi.advanceTimersByTime(10_000));
  expect(result.current.store.getSinceStartMs(Date.now())).toBe(10_000);
});
