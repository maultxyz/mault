import { AddCardButtonGroup } from "@/features/cards/components/add-card-button-group";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: vi.fn() }));

const onAddCard = vi.fn();
const onQuickAdd = vi.fn();
beforeEach(() => vi.clearAllMocks());

it("has one Add card button that opens quick add on phones", () => {
  vi.mocked(useIsMobile).mockReturnValue(true);
  render(<AddCardButtonGroup onAddCard={onAddCard} onQuickAdd={onQuickAdd} />);
  expect(screen.getAllByRole("button")).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "addCard.button" }));
  expect(onQuickAdd).toHaveBeenCalledOnce();
  expect(onAddCard).not.toHaveBeenCalled();
});

it("keeps both ways to add a card on desktop", () => {
  vi.mocked(useIsMobile).mockReturnValue(false);
  render(<AddCardButtonGroup onAddCard={onAddCard} onQuickAdd={onQuickAdd} />);
  fireEvent.click(screen.getByRole("button", { name: "addCard.button" }));
  fireEvent.click(screen.getByRole("button", { name: "quickAdd.button" }));
  expect(onAddCard).toHaveBeenCalledOnce();
  expect(onQuickAdd).toHaveBeenCalledOnce();
});
