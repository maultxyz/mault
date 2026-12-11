import { SetupRaspberryPiDialog } from "@/features/raspberry-pis/components/setup-raspberry-pi-dialog";
import type { PiHostSummary } from "@magic-vault/shared";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => false }));

function host(guid: string, name: string): PiHostSummary {
  return {
    guid,
    name,
    pairedAt: "2026-12-11T00:00:00.000Z",
    sorterDeviceGuid: null,
    update: null,
    lastSeenAt: null,
    connected: true,
    scanState: null,
  };
}

function renderDialog(hosts: PiHostSummary[], onCreateSetupCode = vi.fn()) {
  const props = { open: true, onOpenChange: vi.fn(), onCreateSetupCode };
  const view = render(<SetupRaspberryPiDialog {...props} hosts={hosts} />);
  return { ...view, rerenderWith: (next: PiHostSummary[]) => view.rerender(<SetupRaspberryPiDialog {...props} hosts={next} />) };
}

describe("SetupRaspberryPiDialog", () => {
  it("sends only the name to Mault and keeps the Wi-Fi password on the device", async () => {
    const onCreateSetupCode = vi.fn().mockResolvedValue({ code: "ABCDEFGHJKLM", expiresAt: "2026-12-18T00:00:00.000Z" });
    renderDialog([], onCreateSetupCode);
    fireEvent.change(screen.getByLabelText("raspberryPis.nameLabel"), { target: { value: "Bench Pi" } });
    fireEvent.change(screen.getByLabelText("raspberryPis.setup.wifiNameLabel"), { target: { value: "Home" } });
    fireEvent.change(screen.getByLabelText("raspberryPis.setup.wifiPasswordLabel"), { target: { value: "secret123" } });
    fireEvent.change(screen.getByLabelText("raspberryPis.setup.wifiCountryLabel"), { target: { value: "de" } });
    fireEvent.click(screen.getByRole("button", { name: "raspberryPis.setup.create" }));
    await waitFor(() => expect(onCreateSetupCode).toHaveBeenCalledWith("Bench Pi"));
    expect(JSON.stringify(onCreateSetupCode.mock.calls)).not.toContain("secret123");
    expect(await screen.findByText("ABCD-EFGH-JKLM")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("raspberryPis.setup.waiting");
  });

  it("says the Pi is linked once a new Pi shows up in the list", async () => {
    const existing = host("pi-old", "Old Pi");
    const onCreateSetupCode = vi.fn().mockResolvedValue({ code: "ABCDEFGHJKLM", expiresAt: "2026-12-18T00:00:00.000Z" });
    const { rerenderWith } = renderDialog([existing], onCreateSetupCode);
    fireEvent.change(screen.getByLabelText("raspberryPis.nameLabel"), { target: { value: "Bench Pi" } });
    fireEvent.click(screen.getByRole("button", { name: "raspberryPis.setup.create" }));
    expect(await screen.findByRole("status")).toHaveTextContent("raspberryPis.setup.waiting");
    rerenderWith([host("pi-new", "Bench Pi"), existing]);
    expect(screen.getByRole("status")).toHaveTextContent("raspberryPis.setup.linked");
  });

  it("asks for the Wi-Fi password when a network is named", async () => {
    const onCreateSetupCode = vi.fn();
    renderDialog([], onCreateSetupCode);
    fireEvent.change(screen.getByLabelText("raspberryPis.nameLabel"), { target: { value: "Bench Pi" } });
    fireEvent.change(screen.getByLabelText("raspberryPis.setup.wifiNameLabel"), { target: { value: "Home" } });
    fireEvent.click(screen.getByRole("button", { name: "raspberryPis.setup.create" }));
    await waitFor(() => expect(screen.getByLabelText("raspberryPis.setup.wifiPasswordLabel")).toHaveAttribute("aria-invalid", "true"));
    expect(onCreateSetupCode).not.toHaveBeenCalled();
  });
});
