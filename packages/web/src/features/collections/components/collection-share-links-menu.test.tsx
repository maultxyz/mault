import { CollectionShareLinksMenu } from "@/features/collections/components/collection-share-links-menu";
import type { OrgShareLink } from "@magic-vault/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ links: [] as OrgShareLink[], copyWithToast: vi.fn() }));
vi.mock("react-i18next", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("@/features/share-links/api/use-collection-share-links", () => ({
  useCollectionShareLinks: () => mocks.links,
}));
vi.mock("@/lib/clipboard", () => ({ copyWithToast: mocks.copyWithToast }));

const link: OrgShareLink = {
  guid: "link-1",
  kind: "collection",
  subjectGuid: "c-1",
  subjectName: "Binder",
  purpose: "trade",
  label: "Trade night",
  showsPrices: true,
  showsScans: true,
  createdAt: "2026-12-24T10:00:00.000Z",
  expiresAt: "2099-12-25T10:00:00.000Z",
  token: "token",
  shortCode: "Ab12",
  shortUrl: "https://short.example/Ab12",
};
const onManage = vi.fn();
const renderMenu = () =>
  render(<CollectionShareLinksMenu collectionGuid="c-1" collectionName="Binder" onManage={onManage} />);

beforeEach(() => {
  mocks.links = [];
});

it("shows nothing for a collection without links", () => {
  renderMenu();
  expect(screen.queryByRole("button")).toBeNull();
});

it("lists links to open, copy and manage", async () => {
  mocks.links = [link];
  renderMenu();
  fireEvent.click(screen.getByRole("button", { name: "collectionMenuLabel" }));
  const row = await screen.findByRole("link", { name: /Trade night/ });
  expect(row).toHaveAttribute("href", link.shortUrl);
  fireEvent.click(screen.getByRole("button", { name: "copyLabel" }));
  expect(mocks.copyWithToast).toHaveBeenCalledWith(link.shortUrl, "copied", "copyFailed");
  fireEvent.click(screen.getByRole("button", { name: "manageLinks" }));
  expect(onManage).toHaveBeenCalled();
});
