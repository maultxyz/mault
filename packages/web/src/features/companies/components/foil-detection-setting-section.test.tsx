import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { afterEach, expect, it, vi } from "vitest";
import { DEFAULT_ORG_SETTINGS, type OrgSettingsDraftFormValues } from "@magic-vault/shared";
import type { OrgSettingsDraftSectionProps } from "@/lib/interfaces/settings";
import { FoilDetectionSettingSection } from "./scanning-setting-sections";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: { sorters?: string }) =>
      options?.sorters ? `${key}: ${options.sorters}` : key,
  }),
}));
vi.mock("@tanstack/react-query", () => ({
  useQuery: () => ({
    data: [
      { name: "Uncalibrated sorter", foilLightingSettings: null },
      { name: "Calibrated sorter", foilLightingSettings: {} },
    ],
  }),
}));
vi.mock("@/features/calibration/api/devices", () => ({ devicesQueryOptions: () => ({}) }));
vi.mock("@/features/companies/api/use-organization", () => ({ useOrg: () => ({ activeOrg: { id: "org" } }) }));
vi.mock("@/features/companies/api/use-scanning-settings-visibility", () => ({
  useScanningSettingsVisibility: () => ({
    showsFoilMachineChecks: true,
    showsFoilLightingCheck: true,
    showsFoilGlintCheck: true,
  }),
}));
afterEach(cleanup);

function Section() {
  const { control } = useForm<OrgSettingsDraftFormValues>({
    defaultValues: DEFAULT_ORG_SETTINGS as OrgSettingsDraftFormValues,
  });
  return (
    <FoilDetectionSettingSection
      draft={{ control, isLoading: false, isSaving: false } as OrgSettingsDraftSectionProps["draft"]}
    />
  );
}

it("keeps only the foil check turned on last", () => {
  render(<Section />);
  const labels = ["foilDetection.toggleLabel", "foilDetection.lightingToggleLabel", "foilDetection.glintToggleLabel"];
  for (const label of [...labels, ...labels.toReversed()]) {
    const target = screen.getByRole("switch", { name: label });
    if (target.getAttribute("aria-checked") !== "true") fireEvent.click(target);
    for (const other of labels) {
      expect(screen.getByRole("switch", { name: other })).toHaveAttribute("aria-checked", String(other === label));
    }
  }
});

it("names the sorters that still need calibration once glint is on", () => {
  render(<Section />);
  expect(screen.queryByText(/glintNotCalibrated/)).toBeNull();
  fireEvent.click(screen.getByRole("switch", { name: "foilDetection.glintToggleLabel" }));
  expect(screen.getByText("foilDetection.glintNotCalibrated: Uncalibrated sorter")).toBeInTheDocument();
});
