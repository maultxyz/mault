import { RaspberryPiRunDialog } from "@/features/raspberry-pis/components/raspberry-pi-run-dialog";
import type { PiHostSummary } from "@magic-vault/shared";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const mutateAsync = vi.fn();

vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => false }));

vi.mock("@/features/collections/api/use-collections", () => ({
  useCollections: () => ({
    collections: [
      { guid: "collection-1", name: "Binder" },
      { guid: "collection-2", name: "Bulk" },
    ],
    activeCollection: { guid: "collection-2", name: "Bulk" },
  }),
}));

vi.mock("@/features/raspberry-pis/api/use-raspberry-pis", () => ({
  useRaspberryPiScan: () => ({ mutateAsync, isPending: false }),
}));

const host: PiHostSummary = {
  guid: "pi-1",
  name: "Bench Pi",
  pairedAt: "2026-12-11T00:00:00.000Z",
  sorterDeviceGuid: null,
  update: null,
  lastSeenAt: null,
  connected: true,
  scanState: null,
};

describe("RaspberryPiRunDialog", () => {
  it("starts a run on the Pi into the active collection with auto-feed on", async () => {
    mutateAsync.mockResolvedValue(null);
    const onOpenChange = vi.fn();
    render(<RaspberryPiRunDialog host={host} open onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByRole("button", { name: "hub.run.start" }));
    await waitFor(() =>
      expect(mutateAsync).toHaveBeenCalledWith({
        kind: "start",
        body: { collectionGuid: "collection-2", condition: "NM", autoFeed: true },
      }),
    );
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  it("stays open when the Pi refuses the run", async () => {
    mutateAsync.mockRejectedValue(new Error("busy"));
    const onOpenChange = vi.fn();
    render(<RaspberryPiRunDialog host={host} open onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByRole("switch", { name: "hub.run.autoFeedLabel" }));
    fireEvent.click(screen.getByRole("button", { name: "hub.run.start" }));
    await waitFor(() =>
      expect(mutateAsync).toHaveBeenCalledWith({
        kind: "start",
        body: { collectionGuid: "collection-2", condition: "NM", autoFeed: false },
      }),
    );
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
