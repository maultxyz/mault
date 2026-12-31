import { TokenBackPrompt } from "@/features/cards/components/token-back-prompt";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

vi.mock("react-i18next", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useTranslation: () => ({ t: (key: string) => key }),
}));

const tokenBacks = [
  { name: "Treasure (29)", tcgplayerProductId: 100, image: { small: "https://cards.scryfall.io/small/front/a/b/ab.jpg", normal: "https://cards.scryfall.io/normal/front/a/b/ab.jpg" } },
  { name: "Cat (26)", tcgplayerProductId: 101 },
];

function openSection() {
  fireEvent.click(screen.getByRole("button", { name: /tokenBack\.title/ }));
}

it("stays collapsed until opened, then reports the chosen side and closes", () => {
  const onChoose = vi.fn();
  render(
    <TokenBackPrompt tokenBacks={tokenBacks} selectedSide={null} needsChoice onChoose={onChoose} onChooseNone={vi.fn()} />,
  );
  expect(screen.getByText("tokenBack.badge")).toBeTruthy();
  expect(screen.queryByRole("button", { name: /^Treasure/ })).toBeNull();

  openSection();
  expect(screen.getAllByRole("button", { pressed: false })).toHaveLength(2);
  fireEvent.click(screen.getByRole("button", { name: /^Treasure/ }));
  expect(onChoose).toHaveBeenCalledExactlyOnceWith("Treasure (29)");
  expect(screen.queryByRole("button", { name: /^Treasure/ })).toBeNull();
  expect(screen.getByRole("status").textContent).toBe("tokenBack.chosen");
});

it("accepts a token without another token on its back", () => {
  const onChoose = vi.fn();
  const onChooseNone = vi.fn();
  render(
    <TokenBackPrompt tokenBacks={tokenBacks} selectedSide={null} needsChoice onChoose={onChoose} onChooseNone={onChooseNone} />,
  );
  openSection();
  fireEvent.click(screen.getByRole("button", { name: "tokenBack.none" }));
  expect(onChooseNone).toHaveBeenCalledOnce();
  expect(onChoose).not.toHaveBeenCalled();
});

it("shows the chosen side and lets it change without offering none", () => {
  render(
    <TokenBackPrompt tokenBacks={tokenBacks} selectedSide="Cat (26)" needsChoice={false} onChoose={vi.fn()} onChooseNone={vi.fn()} />,
  );
  expect(screen.getByText("Cat")).toBeTruthy();
  openSection();
  expect(screen.getByRole("button", { name: /^Cat/, pressed: true })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "tokenBack.none" })).toBeNull();
});
