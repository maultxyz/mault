import { DrawerPublicNavLinks, DesktopPublicNavLinks } from "@/components/public-nav-links";
import { PUBLIC_NAV_ACTIVE_CLASS } from "@/lib/constants/nav";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

afterEach(cleanup);

function currentPageLabels() {
  return screen
    .getAllByRole("link")
    .filter((link) => link.getAttribute("aria-current") === "page")
    .map((link) => link.textContent);
}

describe("public navigation", () => {
  it.each([
    ["/features", ["publicNav.pages.features"]],
    ["/features/", ["publicNav.pages.features"]],
    ["/build#wiring", ["publicNav.pages.build"]],
    ["/pricing", ["publicNav.pages.pricing"]],
    ["/", []],
    ["/privacy", []],
  ])("highlights the desktop link for %s", (path, labels) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <DesktopPublicNavLinks />
      </MemoryRouter>,
    );
    expect(currentPageLabels()).toEqual(labels);
  });

  it("moves the desktop highlight to the clicked link", () => {
    render(
      <MemoryRouter initialEntries={["/features"]}>
        <DesktopPublicNavLinks />
      </MemoryRouter>,
    );
    const buildLink = screen.getByRole("link", { name: "publicNav.pages.build" });
    fireEvent.click(buildLink);
    expect(currentPageLabels()).toEqual(["publicNav.pages.build"]);
    expect(buildLink.hasAttribute("data-active")).toBe(true);
  });

  it("highlights the group holding the current page", () => {
    render(
      <MemoryRouter initialEntries={["/discord-bot"]}>
        <DesktopPublicNavLinks />
      </MemoryRouter>,
    );
    const activeClasses = PUBLIC_NAV_ACTIVE_CLASS.split(" ");
    const classesOf = (group: string) =>
      [...screen.getByRole("button", { name: `publicNav.groups.${group}` }).classList];
    expect(classesOf("software")).toEqual(expect.arrayContaining(activeClasses));
    expect(classesOf("hardware")).not.toContain("font-semibold");
    const isCurrentGroup = (group: string) =>
      screen
        .getByRole("button", { name: `publicNav.groups.${group}` })
        .getAttribute("aria-current");
    expect(isCurrentGroup("software")).toBe("true");
    expect(isCurrentGroup("hardware")).toBeNull();
    expect(screen.getAllByRole("list")[0].hasAttribute("aria-orientation")).toBe(false);
  });

  it("highlights the current page in the phone menu", () => {
    render(
      <MemoryRouter initialEntries={["/download"]}>
        <DrawerPublicNavLinks />
      </MemoryRouter>,
    );
    expect(currentPageLabels()).toEqual(["publicNav.pages.download"]);
  });
});
