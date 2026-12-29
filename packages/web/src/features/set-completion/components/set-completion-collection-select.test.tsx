import { SetCompletionCollectionSelect } from "@/features/set-completion/components/set-completion-collection-select";
import { setCompletionScopeOptions, type Collection } from "@magic-vault/shared";
import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));

const magic = { guid: "a", name: "Binder", game: { key: "mtg", name: "Magic" }, sortsByGame: false } as Collection;
const pokemon = { guid: "b", name: "Box", game: { key: "pokemon", name: "Pokemon" }, sortsByGame: false } as Collection;

test("the game picker shows only when there are several games", () => {
  const optionsFor = (collections: Collection[]) => setCompletionScopeOptions(collections, null, null);
  const several = optionsFor([magic, pokemon]);
  const { rerender } = render(
    <SetCompletionCollectionSelect options={several} selected={several[0]} onSelect={() => {}} />,
  );
  expect(screen.getByRole("combobox", { name: "Magic, setCompletion.game" })).toBeTruthy();
  const one = optionsFor([magic]);
  rerender(<SetCompletionCollectionSelect options={one} selected={one[0]} onSelect={() => {}} />);
  expect(screen.getAllByRole("combobox")).toHaveLength(1);
});
