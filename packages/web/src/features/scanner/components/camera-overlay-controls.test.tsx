import { CameraOverlayControls } from "@/features/scanner/components/camera-overlay-controls";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => false }));

const camera = (deviceId: string, label: string) => ({ deviceId, label, kind: "videoinput" }) as MediaDeviceInfo;
const noTorch = { isSupported: false, isOn: false, toggle: vi.fn() };

it("switches the light and shows its state", () => {
  const toggle = vi.fn();
  render(
    <CameraOverlayControls
      torch={{ isSupported: true, isOn: true, toggle }}
      cameras={[]}
      activeCameraId={null}
      onSelectCamera={vi.fn()}
    />,
  );
  const light = screen.getByRole("button", { name: "mobileScan.feedback.torch", pressed: true });
  fireEvent.click(light);
  expect(toggle).toHaveBeenCalledOnce();
});

it("offers the other cameras and marks the open one", async () => {
  const onSelectCamera = vi.fn();
  render(
    <CameraOverlayControls
      torch={noTorch}
      cameras={[camera("back", "Back"), camera("wide", "Wide")]}
      activeCameraId="back"
      onSelectCamera={onSelectCamera}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "mobileScan.chooseCamera" }));
  expect(await screen.findByRole("menuitemcheckbox", { name: "Back" })).toHaveAttribute("aria-checked", "true");
  fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Wide" }));
  expect(onSelectCamera).toHaveBeenCalledWith("wide");
});

it("shows nothing to press with one camera and no light", () => {
  render(
    <CameraOverlayControls
      torch={noTorch}
      cameras={[camera("back", "Back")]}
      activeCameraId="back"
      onSelectCamera={vi.fn()}
    />,
  );
  expect(screen.queryByRole("button")).toBeNull();
});
