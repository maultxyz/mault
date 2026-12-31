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

it("offers each other side and reports the chosen one once the prompt closes", () => {
  const onChoose = vi.fn();
  const { rerender } = render(
    <TokenBackPrompt tokenBacks={tokenBacks} onChoose={onChoose} onChooseNone={vi.fn()} />,
  );
  expect(screen.getAllByRole("button", { pressed: false })).toHaveLength(2);
  fireEvent.click(screen.getByRole("button", { name: /^Treasure/ }));
  expect(onChoose).toHaveBeenCalledExactlyOnceWith("Treasure (29)");

  rerender(<TokenBackPrompt tokenBacks={[]} onChoose={onChoose} onChooseNone={vi.fn()} />);
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.getByRole("status").textContent).toBe("tokenBack.chosen");
});

it("accepts a token without another token on its back", () => {
  const onChoose = vi.fn();
  const onChooseNone = vi.fn();
  render(
    <TokenBackPrompt tokenBacks={tokenBacks} onChoose={onChoose} onChooseNone={onChooseNone} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "tokenBack.none" }));
  expect(onChooseNone).toHaveBeenCalledOnce();
  expect(onChoose).not.toHaveBeenCalled();
});
