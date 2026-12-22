import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import calibration from "@/locales/en/calibration.json";
import { ToFCalibrationPanel } from "./tof-calibration-panel";

vi.mock("@magic-vault/shared", () => ({ TOF_RANGE_MIN_MM: 4, TOF_RANGE_MAX_MM: 15 }));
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
vi.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick }: { children: React.ReactNode; onClick: () => void }) => (
    <button type="button" onClick={onClick}>{children}</button>
  ),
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

it("renders each configured module and the hopper with their own limits and IR fallback", () => {
  const ranges = {
    enabled: true,
    modules: [{ tof: true, lower: 5, upper: 8 }, { tof: false, lower: 5, upper: 8 }],
    hopper: { tof: true, lower: 4, upper: 15 },
  };
  render(
    <ToFCalibrationPanel
      snapshot={{ status: "ready", saved: ranges, draft: ranges, saving: false, saveError: false }}
      moduleCount={2}
      disabled={false}
      onChange={vi.fn()}
      onRetry={vi.fn()}
    />,
  );
  expect(within(screen.getByRole("group", { name: "Module 1" })).getByRole("slider", { name: "Lower limit" })).toHaveValue("5");
  expect(within(screen.getByRole("group", { name: "Module 2" })).getByText(calibration.tof.irFallback)).toBeInTheDocument();
  expect(within(screen.getByRole("group", { name: "Hopper / feeder" })).getByRole("slider", { name: "Upper limit" })).toHaveValue("15");
});
