import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ExperimentalFeaturesPanel } from "./experimental-features-panel";

const mocks = vi.hoisted(() => ({ device: {} as { overlappingRoutes?: boolean } }));

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@/features/calibration/api/use-device", () => ({ useDevice: () => mocks.device }));
vi.mock("@/components/firmware-feature-gate", () => ({
  FirmwareFeatureGate: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const label = "experimentalFeatures.overlappingRoutesLabel";

function renderPanel(overlappingRoutes: boolean) {
  const onChange = vi.fn();
  render(
    <ExperimentalFeaturesPanel
      values={{ autoConnect: false, testOnConnect: true, pipelinedFeed: true, overlappingRoutes }}
      isLoaded
      onChange={onChange}
    />,
  );
  return onChange;
}

afterEach(cleanup);

beforeEach(() => {
  mocks.device = { overlappingRoutes: false };
});

it("turns ludicrous speed on only after the collision warning is confirmed", () => {
  const onChange = renderPanel(false);
  fireEvent.click(screen.getByRole("switch", { name: label }));
  expect(screen.getByText("experimentalFeatures.overlappingRoutesConfirmDescription")).toBeInTheDocument();
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "experimentalFeatures.overlappingRoutesConfirm" }));
  expect(onChange).toHaveBeenCalledWith("overlappingRoutes", true);
});

it("turns ludicrous speed off without asking", () => {
  const onChange = renderPanel(true);
  fireEvent.click(screen.getByRole("switch", { name: label }));
  expect(onChange).toHaveBeenCalledWith("overlappingRoutes", false);
});

it("hides the switch while the feature is off for the organization", () => {
  mocks.device = {};
  renderPanel(false);
  expect(screen.queryByRole("switch", { name: label })).not.toBeInTheDocument();
});
