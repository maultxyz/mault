import { BareShareLinkPage } from "@/app/routes/bare-share-link";
import { publicQueryClient } from "@/lib/query-client";
import { MONITOR_LINK_ISSUER, STORAGE_SHARE_LINK_ISSUER } from "@magic-vault/shared";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ fetchPublicCards: vi.fn() }));
vi.mock("@/features/public-cards/api/public-cards", () => ({
  fetchPublicCards: mocks.fetchPublicCards,
  isPublicCardsUnavailableError: () => false,
}));
vi.mock("@/app/public-link-routes", () => ({
  SHARE_LINK_PAGE_BY_KIND: {
    collection: ({ subjectParam }: { subjectParam: string }) => <p>collection {subjectParam}</p>,
    storage: ({ subjectParam }: { subjectParam: string }) => <p>storage {subjectParam}</p>,
  },
}));

const tokenFrom = (iss: string) => `h.${btoa(JSON.stringify({ iss }))}.s`;
const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <BareShareLinkPage linkGuid="g-1" />
    </MemoryRouter>,
  );

beforeEach(() => {
  publicQueryClient.clear();
  mocks.fetchPublicCards.mockReset();
});

it("opens a private link by the kind in its token", async () => {
  renderAt(`/g-1?t=${tokenFrom(STORAGE_SHARE_LINK_ISSUER)}`);
  expect(await screen.findByText("storage g-1")).toBeInTheDocument();
  renderAt(`/g-1?t=${tokenFrom(MONITOR_LINK_ISSUER)}`);
  expect(await screen.findByText("collection g-1")).toBeInTheDocument();
  expect(mocks.fetchPublicCards).not.toHaveBeenCalled();
});

it("looks up what a public link opens", async () => {
  mocks.fetchPublicCards.mockResolvedValue({ kind: "storage", subjectGuid: "l-1", token: "t" });
  renderAt("/g-1");
  expect(await screen.findByText("storage g-1")).toBeInTheDocument();
});
