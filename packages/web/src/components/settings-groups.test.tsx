import { SettingsGroup } from "@/components/settings-group";
import { SettingsGroups } from "@/components/settings-groups";
import { SettingsPageShell } from "@/components/settings-page-shell";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/hooks/use-element-height", () => ({ useElementHeight: () => 0 }));
vi.mock("@/components/settings-search", () => ({ SettingsSearch: () => null }));

const groups = (
  <SettingsGroups
    items={[
      { id: "games", label: "Games" },
      { id: "data", label: "Card data" },
    ]}
  >
    <SettingsGroup id="games" heading="Games">
      <input aria-label="Game name" />
    </SettingsGroup>
    <SettingsGroup id="data" heading="Card data">
      <p>Sync cards</p>
    </SettingsGroup>
  </SettingsGroups>
);

function CurrentAddress() {
  const { pathname, search } = useLocation();
  return <output>{pathname + search}</output>;
}

function renderInShell(address = "/app/admin/cards") {
  render(
    <MemoryRouter initialEntries={[address]}>
      <CurrentAddress />
      <SettingsPageShell searchScope={{ area: "admin", page: "cards" }} title="Games and cards" description="Set up games">
        {groups}
      </SettingsPageShell>
    </MemoryRouter>,
  );
}

describe("SettingsGroups", () => {
  it("shows one group per tab and keeps what was typed in the others", async () => {
    const user = userEvent.setup();
    renderInShell();
    await user.type(screen.getByRole("textbox", { name: "Game name" }), "Magic");
    await user.click(screen.getByRole("tab", { name: "Card data" }));
    expect(screen.getByRole("tabpanel", { name: "Card data" })).toBeTruthy();
    expect(screen.queryByRole("tabpanel", { name: "Games" })).toBeNull();
    await user.click(screen.getByRole("tab", { name: "Games" }));
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Game name" }).value).toBe("Magic");
  });

  it("saves the open tab in the address and opens it from there", async () => {
    const user = userEvent.setup();
    renderInShell("/app/admin/cards?tab=data");
    expect(screen.getByRole("tabpanel", { name: "Card data" })).toBeTruthy();
    await user.click(screen.getByRole("tab", { name: "Games" }));
    expect(screen.getByText("/app/admin/cards?tab=games")).toBeTruthy();
  });

  it("opens the tab of a field that turns invalid", async () => {
    const user = userEvent.setup();
    renderInShell();
    const field = screen.getByRole("textbox", { name: "Game name" });
    await user.click(screen.getByRole("tab", { name: "Card data" }));
    field.setAttribute("aria-invalid", "true");
    await waitFor(() => expect(screen.getByRole("tabpanel", { name: "Games" })).toBeTruthy());
  });

  it("lists every group outside the desktop settings page", () => {
    render(<MemoryRouter>{groups}</MemoryRouter>);
    expect(screen.queryByRole("tab")).toBeNull();
    expect(screen.getByRole("heading", { name: "Games" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Card data" })).toBeTruthy();
  });
});
