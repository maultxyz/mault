import { FoilGlintCalibrationLog } from "@/features/calibration/components/foil-glint-calibration-log";
import { FOIL_GLINT_CALIBRATION_LOG_COLLAPSED_COUNT } from "@/lib/constants/calibration";
import {
  FOIL_GLINT_CALIBRATION_CLIPPED_LEVELS,
  FOIL_GLINT_CALIBRATION_UNLIT_LEVELS,
  FOIL_GLINT_DEFAULT_DETECTION_SETTINGS,
  FOIL_GLINT_SINGLE_LED_KEYS,
  type FoilGlintCalibrationCard,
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
const settings = {
  ...FOIL_GLINT_DEFAULT_DETECTION_SETTINGS,
  cameraExposure: CAMERA_EXPOSURE,
};

const card = (
  cardNumber: number,
  isFoil: boolean,
  glintCount: number,
  isRemoved = false,
): FoilGlintCalibrationCard => ({
  guid: `card-${cardNumber}`,
  cardNumber,
  isRemoved,
  isFoil,
  thumbnailUrl: null,
    profilesByCameraExposure: [
      {
        cameraExposure: CAMERA_EXPOSURE,
        profile: {
          facePixelCount: 1000,
          glintCountsByLed: FOIL_GLINT_SINGLE_LED_KEYS.map(() =>
            FOIL_GLINT_CALIBRATION_UNLIT_LEVELS.map(() =>
              FOIL_GLINT_CALIBRATION_CLIPPED_LEVELS.map(() => glintCount),
            ),
          ),
        },
      },
    ],
});

it("marks only the cards that read as the other kind, newest first", () => {
  render(
    <FoilGlintCalibrationLog
      cards={[card(1, true, 50), card(2, true, 0), card(3, false, 50)]}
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
    <FoilGlintCalibrationLog
      cards={[card(1, true, 50), card(2, true, 0, true)]}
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
  const cardCount = FOIL_GLINT_CALIBRATION_LOG_COLLAPSED_COUNT + 2;
  render(
    <FoilGlintCalibrationLog
      cards={Array.from({ length: cardCount }, (_, index) => card(index + 1, true, 50))}
      recommendedSettings={null}
      onRemovedChange={vi.fn()}
    />,
  );
  expect(screen.getAllByRole("listitem")).toHaveLength(
    FOIL_GLINT_CALIBRATION_LOG_COLLAPSED_COUNT,
  );
  expect(screen.getAllByRole("listitem")[0]).toHaveTextContent(`card ${cardCount}`);
  fireEvent.click(screen.getByRole("button", { name: "showAll" }));
  expect(screen.getAllByRole("listitem")).toHaveLength(cardCount);
  expect(screen.getByRole("button", { name: "showFewer" })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
});
