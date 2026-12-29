import { SetCompletionList } from "@/features/set-completion/components/set-completion-list";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SET_COMPLETION_PAGE_SIZE, type SetCompletionPage } from "@magic-vault/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, test, vi } from "vitest";

const { apiGet, viewport } = vi.hoisted(() => ({ apiGet: vi.fn(), viewport: { isMobile: false } }));
vi.mock("@/lib/api/client", () => ({ apiGet }));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => viewport.isMobile }));

const SET_COUNT = SET_COMPLETION_PAGE_SIZE + 1;

function requestedParams(path: string) {
  return new URL(path, "http://localhost").searchParams;
}

beforeEach(() => {
  viewport.isMobile = false;
  Element.prototype.scrollIntoView = vi.fn();
  apiGet.mockReset();
  apiGet.mockImplementation(async (path: string) => {
    const page = Number(requestedParams(path).get("page"));
    const data: SetCompletionPage = {
      items: [
        { code: `p${page}`, name: `Set on page ${page}`, cardCount: 10, ownedCount: 10, previewImages: ["/card.jpg"] },
      ],
      total: SET_COUNT,
      page,
      pageSize: SET_COMPLETION_PAGE_SIZE,
      playsetSize: 4,
      totals: { setCount: SET_COUNT, startedCount: 0, completeCount: SET_COUNT, cardCount: 10 * SET_COUNT, ownedCardCount: 10 * SET_COUNT },
    };
    return { success: true, message: "", data };
  });
});

function renderList() {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <TooltipProvider>
        <MemoryRouter initialEntries={["/app/sets?collection=guid"]}>
          <SetCompletionList scope="guid" />
        </MemoryRouter>
      </TooltipProvider>
    </QueryClientProvider>,
  );
}

test.each([false, true])("sets load one page at a time (phone: %s)", async (isMobile) => {
  viewport.isMobile = isMobile;
  renderList();
  const firstSet = await screen.findByRole("link", { name: /Set on page 1/ });
  expect(firstSet.textContent).toContain("setCompletion.status.complete");
  expect(apiGet).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "pagination.next" }));
  expect(await screen.findByRole("link", { name: /Set on page 2/ })).toBeTruthy();
  expect(screen.queryByRole("link", { name: /Set on page 1/ })).toBeNull();
});

test("searching goes back to the first page", async () => {
  renderList();
  await screen.findByRole("link", { name: /Set on page 1/ });
  fireEvent.click(screen.getByRole("button", { name: "pagination.next" }));
  await screen.findByRole("link", { name: /Set on page 2/ });
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zen" } });
  await waitFor(() => {
    const params = requestedParams(apiGet.mock.lastCall?.[0]);
    expect([params.get("search"), params.get("page")]).toEqual(["zen", "1"]);
  });
});

test("counting playsets reloads the list and carries over to the set's link", async () => {
  renderList();
  await screen.findByRole("link", { name: /Set on page 1/ });
  fireEvent.click(screen.getByRole("combobox", { name: /setCompletion.goal.label/ }));
  const playset = await screen.findByRole("option", { name: "setCompletion.goal.playset" });
  fireEvent.mouseMove(playset);
  fireEvent.click(playset);
  await waitFor(() => expect(requestedParams(apiGet.mock.lastCall?.[0]).get("goal")).toBe("playset"));
  expect(screen.getByRole("link", { name: /Set on page 1/ }).getAttribute("href")).toContain("goal=playset");
});
