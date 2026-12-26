import { MachineCameraView } from "@/features/machines/components/machine-camera-view";
import type { MachinePanelProps } from "@/lib/interfaces/machines";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";

const sendMachineCommand = vi.fn((..._args: unknown[]) => new Promise(() => {}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@/features/machines/api/machines", () => ({
  sendMachineCommand: (...args: unknown[]) => sendMachineCommand(...args),
}));
vi.mock("@/features/machines/api/use-machine-camera-frame", () => ({
  useMachineCameraFrame: () => ({ imageUrl: null, isConnecting: false }),
}));

it("keeps the emergency stop usable while a pause is still being sent", async () => {
  const machine = {
    machineId: "machine-1",
    name: "Sorter",
    canPause: true,
    canEmergencyStop: true,
  } as MachinePanelProps["machine"];
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MachineCameraView machine={machine} />
    </QueryClientProvider>,
  );
  const pause = screen.getByRole("button", { name: "controls.pause" });
  fireEvent.click(pause);
  await waitFor(() => expect(pause).toBeDisabled());
  const stop = screen.getByRole("button", { name: "controls.emergencyStop" });
  expect(stop).toBeEnabled();
  fireEvent.click(stop);
  await waitFor(() => expect(sendMachineCommand).toHaveBeenLastCalledWith("machine-1", "emergencyStop"));
});
