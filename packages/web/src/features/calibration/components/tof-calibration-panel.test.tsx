import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import calibration from "@/locales/en/calibration.json";
import { ToFCalibrationPanel } from "./tof-calibration-panel";

vi.mock("@magic-vault/shared", () => ({
  TOF_RANGE_MIN_MM: 4,
  TOF_RANGE_MAX_MM: 15,
  TOF_NO_TARGET_MM_THRESHOLD: 8000,
}));
vi.mock("@/components/slider-field", () => ({
  SliderField: ({ label, value, min, max }: { label: string; value: number; min: number; max: number }) => (
    <input type="range" aria-label={label} value={value} min={min} max={max} readOnly />
  ),
}));
vi.mock("@/components/settings-section", () => ({
  SettingsSection: ({ children, heading }: { children: React.ReactNode; heading: string }) => (
    <section><h2>{heading}</h2>{children}</section>
  ),
}));
vi.mock("@/components/callout", () => ({
  Callout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock("@/components/ui/badge", () => ({
  Badge: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));
vi.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    onClick,
    disabled,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
    disabled?: boolean;
  }) => (
    <button type="button" onClick={onClick} disabled={disabled}>{children}</button>
  ),
}));
vi.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  TooltipTrigger: ({ render: trigger }: { render: React.ReactNode }) => <>{trigger}</>,
  TooltipContent: ({ children }: { children: React.ReactNode }) => <span className="sr-only">{children}</span>,
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, values: Record<string, unknown> = {}) => {
      let text = key.split(".").reduce<unknown>((value, part) => (value as Record<string, unknown>)[part], calibration) as string;
      for (const [name, value] of Object.entries(values)) text = text.replaceAll(`{{${name}}}`, String(value));
      return text;
    },
  }),
}));

afterEach(cleanup);

it("renders instructions above hopper/feeder first, modules after, and per-sensor monitor controls", () => {
  const ranges = {
    enabled: true,
    modules: [{ tof: true, lower: 5, upper: 8 }, { tof: false, lower: 5, upper: 8 }],
    hopper: { tof: true, lower: 4, upper: 15 },
  };
  const onToggleMonitor = vi.fn();
  render(
    <ToFCalibrationPanel
      snapshot={{ status: "ready", saved: ranges, draft: ranges, saving: false, saveError: false }}
      moduleCount={2}
      disabled={false}
      onChange={vi.fn()}
      onRetry={vi.fn()}
      monitoredModules={[1]}
      sensorReadings={{ 1: { mm: 6, detected: true } }}
      canMonitor
      onToggleMonitor={onToggleMonitor}
    />,
  );
  const instructions = screen.getByText(calibration.tof.instructions);
  const groups = screen.getAllByRole("group");
  expect(groups.map((group) => group.getAttribute("aria-label"))).toEqual([
    "Hopper / feeder",
    "Module 1",
    "Module 2",
  ]);
  expect(instructions.compareDocumentPosition(groups[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(within(groups[0]).getByRole("slider", { name: "Upper limit" })).toHaveValue("15");
  expect(within(groups[1]).getByRole("slider", { name: "Lower limit" })).toHaveValue("5");
  expect(within(groups[1]).getByText("Card detected · 6 mm")).toBeInTheDocument();
  expect(within(groups[2]).getByText(calibration.tof.irFallback)).toBeInTheDocument();

  fireEvent.click(within(groups[0]).getByRole("button", { name: "Monitor" }));
  fireEvent.click(within(groups[1]).getByRole("button", { name: "Stop" }));
  expect(onToggleMonitor.mock.calls).toEqual([[0], [1]]);
});
