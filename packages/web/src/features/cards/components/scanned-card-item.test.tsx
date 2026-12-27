import { ScannedCardItem } from "@/features/cards/components/scanned-card-item";
import type { PlayingCardWithDistance } from "@magic-vault/shared";
import { render } from "@testing-library/react";
import { expect, it, vi } from "vitest";

const priceOf = vi.fn((..._args: unknown[]) => 12);
const priceAtScanOf = vi.fn((..._args: unknown[]) => 10);
vi.mock("react-i18next", async (importOriginal) => ({ ...(await importOriginal<object>()), useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({ useFeatureFlag: () => true }));
vi.mock("@/hooks/use-price-source", () => ({
  usePriceSource: () => ({ priceOf, priceAtScanOf, format: (price: number) => `$${price}` }),
}));

it("prices a stamped copy by its stamp, now and at the scan", () => {
  const card = { id: "1", name: "Pikachu", set: "base1", collectorNumber: "58", rarity: "common", image: {}, distance: 0, confidence: 1 } as unknown as PlayingCardWithDistance;
  render(<ScannedCardItem card={card} onOpen={() => {}} foilType="holo" isFoil stamp="1st-edition" />);
  const finish = { isFoil: true, foilType: "holo", stamp: "1st-edition" };
  expect(priceOf).toHaveBeenCalledWith(card, finish, undefined);
  expect(priceAtScanOf).toHaveBeenCalledWith(card, finish, undefined);
});
