import { describe, expect, it } from "vitest";
import { pageNeedsScannerState } from "./scanner-state-paths";

describe("pageNeedsScannerState", () => {
  it.each(["/app/home", "/app/home/", "/app/library", "/app/account/settings", "/app/settings/billing"])(
    "waits on %s",
    (path) => expect(pageNeedsScannerState(path)).toBe(false),
  );
  it.each([
    "/app",
    "/app/scan",
    "/app/sorter",
    "/app/calibrate/layout",
    "/app/collections/some-guid",
    "/app/orders/pricing",
    "/app/settings/sounds",
    "/app/a-page-added-later",
  ])("loads on %s", (path) => expect(pageNeedsScannerState(path)).toBe(true));
});
