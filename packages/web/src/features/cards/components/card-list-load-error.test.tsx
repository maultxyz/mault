import { CardListLoadError } from "@/features/cards/components/card-list-load-error";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

afterEach(cleanup);

it("offers to clear the filters that made the card list fail", () => {
  const onClearQuery = vi.fn();
  render(<CardListLoadError message="failed" hasQuery onClearQuery={onClearQuery} onRetry={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "cardToolbar.clearSearchAndFilters" }));
  expect(onClearQuery).toHaveBeenCalledOnce();
});

it("only offers a retry when nothing is filtered", () => {
  render(<CardListLoadError message="failed" hasQuery={false} onClearQuery={vi.fn()} onRetry={vi.fn()} />);
  expect(screen.getAllByRole("button")).toHaveLength(1);
});
