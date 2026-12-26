import { useOnOpen } from "@/hooks/use-on-open";
import { renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";

it("runs once each time it opens, with the latest callback", () => {
  const first = vi.fn();
  const refreshed = vi.fn();
  const { rerender } = renderHook(({ open, onOpen }) => useOnOpen(open, onOpen), {
    initialProps: { open: true, onOpen: first },
  });
  expect(first).toHaveBeenCalledTimes(1);
  rerender({ open: true, onOpen: refreshed });
  expect(refreshed).not.toHaveBeenCalled();
  rerender({ open: false, onOpen: refreshed });
  rerender({ open: true, onOpen: refreshed });
  expect(refreshed).toHaveBeenCalledTimes(1);
});
