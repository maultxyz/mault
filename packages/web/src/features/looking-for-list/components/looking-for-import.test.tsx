import { LookingForImportPageContent } from "@/features/looking-for-list/components/looking-for-import-page-content";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const WAIT = { timeout: 4000 };
const apiPost = vi.fn();
const navigate = vi.fn();

vi.mock("react-router-dom", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useNavigate: () => navigate,
  useBlocker: () => ({ state: "unblocked" }),
}));
vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  apiGet: (path: string) =>
    Promise.resolve(
      path.includes("/overview")
        ? { success: true, data: { canEdit: true, mostWanted: [], games: [] } }
        : { success: true, data: [] },
    ),
  apiPost: (path: string, body: unknown) => apiPost(path, body),
  publicGet: () =>
    Promise.resolve({ success: true, data: [{ key: "mtg", name: "Magic", languages: ["en"] }] }),
}));
vi.mock("@/features/companies/api/use-organization", () => ({
  useOrg: () => ({ activeOrg: { id: "org-1" } }),
}));
vi.mock("@/features/collections/api/use-collections", () => ({
  useCollections: () => ({ activeCollection: null }),
}));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@/lib/toast", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const paste = (text: string) =>
  fireEvent.change(screen.getByLabelText("pickImport.source.pasteLabel"), { target: { value: text } });

async function press(name: string) {
  const button = await screen.findByRole("button", { name }, WAIT);
  await waitFor(() => expect(button).not.toBeDisabled(), WAIT);
  fireEvent.click(button);
}

describe("want list import", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiPost.mockResolvedValue({
      success: true,
      data: {
        newCardCount: 1,
        alreadyListedCount: 0,
        unmatchedRowCount: 1,
        unmatchedRows: [{ lineNumber: 2, name: "Typo", setCode: null, collectorNumber: null, quantity: 1 }],
        newCards: [],
      },
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <LookingForImportPageContent />
        </MemoryRouter>
      </QueryClientProvider>,
    );
  });

  it("goes from a typed list to review, then adds the cards", async () => {
    paste("4 Lightning Bolt\nTypo");
    await press("pickImport.actions.next");
    expect(await screen.findByText("Typo", {}, WAIT)).toBeInTheDocument();
    expect(apiPost.mock.calls[0][0]).toBe("/api/looking-for-list/csv-import/preview");
    await press("lookingFor.import.add");
    await waitFor(() => expect(navigate).toHaveBeenCalledWith("/app/looking-for"), WAIT);
    const [path, body] = apiPost.mock.calls[1];
    expect(path).toBe("/api/looking-for-list/csv-import");
    expect(body.gameKey).toBe("mtg");
    expect(body.rows.map((row: { name: string }) => row.name)).toEqual(["Lightning Bolt", "Typo"]);
  });

  it("asks for the name column when the file has an unknown one", async () => {
    paste("Karte,Edition\nSol Ring,LEA");
    await press("pickImport.actions.next");
    const nameColumn = await screen.findByLabelText(/fields\.name/, {}, WAIT);
    expect(nameColumn).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "pickImport.actions.next" })).toBeDisabled();
  });

  it("skips column matching for a known export", async () => {
    paste("Count,Name,Edition,Condition,Language,Foil,Collector Number,Alter,Proxy,Purchase Price\n1,Sol Ring,lea,NM,English,,270,,,");
    await press("pickImport.actions.next");
    await waitFor(() => expect(apiPost).toHaveBeenCalledTimes(1), WAIT);
    expect(apiPost.mock.calls[0][1].rows[0].name).toBe("Sol Ring");
  });
});
