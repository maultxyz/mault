import { apiGet } from "@/lib/api/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/client", () => ({ neon: { auth: { signOut: vi.fn() } } }));
vi.mock("@/lib/auth/session", () => ({
  getAuthSession: async () => ({ token: "user-token" }),
  getOrgId: () => "org-1",
  refreshAuthTokenRejectedByApi: vi.fn(),
}));

const fetchMock = vi.fn(async (url: string) =>
  Response.json(
    url.endsWith("/app-bootstrap")
      ? { success: true, data: { orgId: "org-1", responses: { "/billing": { data: "bundled" } } } }
      : { data: url },
  ),
);

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockClear();
  window.history.replaceState(null, "", "/");
});

it("public pages never load the app bootstrap", async () => {
  window.history.replaceState(null, "", "/pricing");
  expect(await apiGet("/api/billing")).toEqual({ data: "/api/billing" });
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it("app pages take bundled data once and load the rest alone", async () => {
  window.history.replaceState(null, "", "/app/home");
  const [billing, bins] = await Promise.all([apiGet("/api/billing"), apiGet("/api/bins")]);
  expect(billing).toEqual({ data: "bundled" });
  expect(bins).toEqual({ data: "/api/bins" });
  expect(await apiGet("/api/billing")).toEqual({ data: "/api/billing" });
  expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(["/api/app-bootstrap", "/api/bins", "/api/billing"]);
});
