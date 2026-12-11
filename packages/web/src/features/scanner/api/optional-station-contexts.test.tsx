import { useOptionalActiveCollection } from "@/features/collections/api/use-collections";
import { useIsScanTimerActive } from "@/features/scanner/api/use-scanned-cards";
import { renderHook } from "@testing-library/react";
import { expect, it } from "vitest";

it("reads no scan timer outside a scanned cards provider", () => {
  expect(renderHook(() => useIsScanTimerActive()).result.current).toBe(false);
});

it("reads no active collection outside a collections provider", () => {
  expect(renderHook(() => useOptionalActiveCollection()).result.current).toBeNull();
});
