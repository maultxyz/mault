import { ShareLinkDialog } from "@/components/share-link-dialog";
import { apiPut } from "@/lib/api/client";
import type { OrgShareLink } from "@magic-vault/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const tradeLink: OrgShareLink = {
  guid: "link-1",
  kind: "collection",
  subjectGuid: "collection-1",
  subjectName: "Binder",
  purpose: "trade",
  label: "Trade night",
  showsPrices: true,
  showsScans: true,
  requiresGuestContact: true,
  requiresGuestAccount: false,
  shortDomain: null,
  createdAt: "2026-12-24T10:00:00.000Z",
  expiresAt: "2099-12-25T10:00:00.000Z",
  token: "token",
  shortCode: "Ab12",
  shortUrl: "https://short.example/Ab12",
};

let storedLinks: OrgShareLink[] = [];
let enabledFlags: string[] = [];

vi.mock("@/lib/api/client", () => ({
  apiGet: vi.fn(async () => ({ success: true, data: storedLinks })),
  apiPost: vi.fn(async () => ({ success: true })),
  apiPut: vi.fn(async () => ({ success: true })),
}));
vi.mock("@/lib/toast", () => ({ toast: { success: () => {}, error: () => {} } }));
vi.mock("@/features/companies/api/use-organization", () => ({
  useOrg: () => ({ activeOrg: { id: "org-1" } }),
}));
vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({
  useFeatureFlag: (key: string) => enabledFlags.includes(key),
}));

Object.defineProperty(window, "matchMedia", {
  configurable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }),
});

function renderDialog(createLink = vi.fn(), startsWithNewTradeLink = false) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ShareLinkDialog
        open
        subjectGuid="collection-1"
        title="Share collection"
        description="Description"
        revokedMessage="Revoked"
        createLink={createLink}
        revokeLinks={vi.fn()}
        startsWithNewTradeLink={startsWithNewTradeLink}
      />
    </QueryClientProvider>,
  );
}

describe("ShareLinkDialog", () => {
  beforeEach(() => {
    storedLinks = [];
    enabledFlags = ["shareLinkEditing", "shareLinkLabels"];
    vi.mocked(apiPut).mockClear();
  });

  it("starts on the new link form when nothing is shared yet, then shows the created link", async () => {
    const createLink = vi.fn(async () => {
      storedLinks = [tradeLink];
      return tradeLink;
    });
    renderDialog(createLink);
    fireEvent.click(await screen.findByRole("button", { name: "shareLink.create" }));
    expect(await screen.findByDisplayValue("https://short.example/Ab12")).toBeTruthy();
    expect(createLink).toHaveBeenCalledOnce();
  });

  it("opens a link from its row and goes back to the list", async () => {
    storedLinks = [tradeLink];
    renderDialog();
    fireEvent.click(await screen.findByRole("button", { name: /^Trade night/ }));
    expect(screen.getByDisplayValue("https://short.example/Ab12")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "back" }));
    expect(screen.getByRole("button", { name: /^Trade night/ })).toBeTruthy();
  });

  it("edits a link straight from its row and saves only once something changed", async () => {
    storedLinks = [tradeLink];
    renderDialog();
    fireEvent.click(await screen.findByRole("button", { name: "editLabel" }));
    const save = screen.getByRole<HTMLButtonElement>("button", { name: "save" });
    expect(save.disabled).toBe(true);
    expect(screen.queryByText("shareLink.expiryLabel")).toBeNull();
    fireEvent.click(screen.getByRole("switch", { name: "shareLink.showPrices" }));
    await waitFor(() => expect(save.disabled).toBe(false));
    fireEvent.click(save);
    await waitFor(() =>
      expect(apiPut).toHaveBeenCalledWith(
        "/api/share-links/link-1",
        expect.objectContaining({ label: "Trade night", showPrices: false, requireGuestContact: true }),
      ),
    );
    expect(await screen.findByRole("button", { name: /^Trade night/ })).toBeTruthy();
  });

  it("offers no editing while the feature is off", async () => {
    storedLinks = [tradeLink];
    enabledFlags = [];
    renderDialog();
    fireEvent.click(await screen.findByRole("button", { name: /^Trade night/ }));
    expect(screen.queryByRole("button", { name: "edit" })).toBeNull();
  });

  it("shows the existing trade link instead of making another", async () => {
    storedLinks = [tradeLink];
    renderDialog(vi.fn(), true);
    expect(await screen.findByText("existingTradeLink")).toBeTruthy();
    expect(screen.getByDisplayValue("https://short.example/Ab12")).toBeTruthy();
  });
});
