import { PublicCardResultsToolbar } from "@/features/public-cards/components/public-card-results-toolbar";
import { PUBLIC_CARD_SORTS } from "@magic-vault/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: { value?: string }) =>
      options?.value ? `${key} ${options.value}` : key,
  }),
}));

vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => false }));

it("removes one filter from its chip and all of them at once", () => {
  const remove = vi.fn();
  const onClearFilters = vi.fn();
  render(
    <PublicCardResultsToolbar
      total={14}
      appliedFilters={[
        { key: "sets-blb", name: "Set", value: "Bloomburrow", remove },
        { key: "rarities-rare", name: "Rarity", value: "Rare", remove: vi.fn() },
      ]}
      onClearFilters={onClearFilters}
      onOpenFilters={() => {}}
      sort={PUBLIC_CARD_SORTS[0]}
      sorts={PUBLIC_CARD_SORTS}
      onSortChange={() => {}}
      gameSwitcher={null}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "cardFilters.removeApplied Bloomburrow" }));
  expect(remove).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole("button", { name: "cardFilters.clearAll" }));
  expect(onClearFilters).toHaveBeenCalledOnce();
  expect(screen.getByRole("status")).toHaveTextContent("publicBrowse.resultCount");
});
