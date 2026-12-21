import { HOME_PATH } from "@/lib/constants/nav";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { createMemoryRouter, RouterProvider, type RouteObject } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

async function routesWithMarketingPages(value: string | undefined): Promise<RouteObject[]> {
  vi.resetModules();
  Object.assign(window, { __ENV__: value === undefined ? {} : { VITE_MARKETING_PAGES: value } });
  return (await import("@/app/router")).routes;
}

function topLevelRoute(routes: RouteObject[], path: string): RouteObject | undefined {
  return routes[0].children?.find((route) => route.path === path);
}

afterEach(() => {
  Object.assign(window, { __ENV__: {} });
  vi.unstubAllGlobals();
});

describe("public website switch", () => {
  it("keeps the marketing pages when the switch is unset", async () => {
    const routes = await routesWithMarketingPages(undefined);
    expect((topLevelRoute(routes, "/")?.element as ReactElement).props).toEqual({ path: "/" });
  });

  it("opens the app from the home page and sends guides to mault.xyz when hidden", async () => {
    const routes = await routesWithMarketingPages("false");
    expect((topLevelRoute(routes, "/")?.element as ReactElement).props).toMatchObject({
      to: HOME_PATH,
      replace: true,
    });
    expect(topLevelRoute(routes, "/privacy")).toBeDefined();
    const replace = vi.fn();
    vi.stubGlobal("location", { ...window.location, replace });
    const features = topLevelRoute(routes, "/features")!;
    render(
      <RouterProvider
        router={createMemoryRouter([features], { initialEntries: ["/features?tab=scan#top"] })}
      />,
    );
    expect(replace).toHaveBeenCalledWith("https://mault.xyz/features?tab=scan#top");
  });
});
