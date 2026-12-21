import { FoilLightingCalibrationLog } from "@/features/calibration/components/foil-lighting-calibration-log";
import { FOIL_LIGHTING_CALIBRATION_LOG_COLLAPSED_COUNT } from "@/lib/constants/calibration";
import {
  FOIL_COLOR_SHIFT_LED_PAIR_COUNT,
  type FoilLightingCalibrationCard,
  type FoilLightingDetectionSettings,
} from "@magic-vault/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: { number?: number }) =>
      [key.split(".").slice(2).join("."), options?.number].filter(Boolean).join(" "),
  }),
}));

const CAMERA_EXPOSURE = 625;
const settings: FoilLightingDetectionSettings = {
  litLedKeys: ["led1", "led5", "led6"],
  colorShiftThreshold: 0.02,
  cameraExposure: CAMERA_EXPOSURE,
};

const card = (
  cardNumber: number,
  isFoil: boolean,
  colorShift: number,
  isRemoved = false,
): FoilLightingCalibrationCard => ({
  guid: `card-${cardNumber}`,
  cardNumber,
  isRemoved,
  isFoil,
  thumbnailUrl: null,
    profilesByCameraExposure: [
      {
        cameraExposure: CAMERA_EXPOSURE,
        profile: {
          colorShiftByLedPair: Array(FOIL_COLOR_SHIFT_LED_PAIR_COUNT).fill(colorShift),
        },
      },
    ],
});

it("marks only the cards that read as the other kind, newest first", () => {
  render(
    <FoilLightingCalibrationLog
      cards={[card(1, true, 0.05), card(2, true, 0), card(3, false, 0.05)]}
      recommendedSettings={settings}
      onRemovedChange={vi.fn()}
    />,
  );
  const [third, second, first] = screen.getAllByRole("listitem");
  expect(within(third).getByText("readAs.foil")).toBeInTheDocument();
  expect(within(second).getByText("readAs.nonFoil")).toBeInTheDocument();
  expect(within(first).queryByText(/readAs/)).toBeNull();
});

it("removes a card and puts a removed one back", () => {
  const onRemovedChange = vi.fn();
  render(
    <FoilLightingCalibrationLog
      cards={[card(1, true, 0.05), card(2, true, 0, true)]}
      recommendedSettings={null}
      onRemovedChange={onRemovedChange}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "removeCard 1" }));
  fireEvent.click(screen.getByRole("button", { name: "putBackCard 2" }));
  expect(onRemovedChange.mock.calls).toEqual([
    [{ cardGuid: "card-1", isRemoved: true }],
    [{ cardGuid: "card-2", isRemoved: false }],
  ]);
});

it("shows only the newest cards until every card is asked for", () => {
  const cardCount = FOIL_LIGHTING_CALIBRATION_LOG_COLLAPSED_COUNT + 2;
  render(
    <FoilLightingCalibrationLog
      cards={Array.from({ length: cardCount }, (_, index) => card(index + 1, true, 50))}
      recommendedSettings={null}
      onRemovedChange={vi.fn()}
    />,
  );
  expect(screen.getAllByRole("listitem")).toHaveLength(
    FOIL_LIGHTING_CALIBRATION_LOG_COLLAPSED_COUNT,
  );
  expect(screen.getAllByRole("listitem")[0]).toHaveTextContent(`card ${cardCount}`);
  fireEvent.click(screen.getByRole("button", { name: "showAll" }));
  expect(screen.getAllByRole("listitem")).toHaveLength(cardCount);
  expect(screen.getByRole("button", { name: "showFewer" })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
});
