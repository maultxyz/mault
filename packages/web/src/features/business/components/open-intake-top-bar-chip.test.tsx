import { OpenIntakeTopBarChip } from "@/features/business/components/open-intake-top-bar-chip";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  state: { openBuy: null as object | null, acceptingBuy: null as object | null },
}));
const lot = { guid: "lot-1", customerName: "Sam", cardCount: 12 };

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@/features/collections/api/use-collections", () => ({
  useCollections: () => ({ activeCollection: { guid: "binder" } }),
}));
vi.mock("@/features/business/api/use-open-buy", () => ({ useOpenBuy: () => mocks.state }));

function renderChip(isCompact?: boolean) {
  render(
    <MemoryRouter>
      <OpenIntakeTopBarChip isCompact={isCompact} />
    </MemoryRouter>,
  );
}
afterEach(cleanup);

it("stays hidden when no intake is open", () => {
  mocks.state = { openBuy: null, acceptingBuy: null };
  renderChip();
  expect(screen.queryByRole("link")).toBeNull();
});

it("links to the open intake", () => {
  mocks.state = { openBuy: lot, acceptingBuy: null };
  renderChip();
  expect(screen.getByRole("link").getAttribute("href")).toContain("lot-1");
});

it("still shows on phones while the intake is being finished", () => {
  mocks.state = { openBuy: null, acceptingBuy: lot };
  renderChip(true);
  expect(screen.getByRole("link", { name: "scannerBuy.chipTitle" }).textContent).toBe("scannerBuy.topBar");
});
