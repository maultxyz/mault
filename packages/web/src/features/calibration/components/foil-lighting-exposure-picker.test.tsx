import { FoilLightingExposurePicker } from "@/features/calibration/components/foil-lighting-exposure-picker";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

it("adds and removes exposures in their order", () => {
  const onChange = vi.fn();
  render(
    <FoilLightingExposurePicker
      cameraExposures={[312.5, 625, 1250]}
      chosenCameraExposures={[625, 1250]}
      disabled={false}
      onChange={onChange}
    />,
  );
  fireEvent.click(screen.getByRole("checkbox", { name: "312.5" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "625" }));
  expect(onChange.mock.calls).toEqual([[[312.5, 625, 1250]], [[1250]]]);
});

it("asks for an exposure when none is chosen", () => {
  render(
    <FoilLightingExposurePicker
      cameraExposures={[625]}
      chosenCameraExposures={[]}
      disabled={false}
      onChange={vi.fn()}
    />,
  );
  expect(screen.getByRole("status")).toHaveTextContent("noExposureChosen");
});
