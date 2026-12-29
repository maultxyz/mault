import type { ImpersonationSession } from "@magic-vault/shared";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  getAuthSession: vi.fn(),
  refreshAuthTokenRejectedByApi: vi.fn(),
}));

vi.mock("i18next", () => ({ default: { t: (key: string) => key } }));
vi.mock("@/lib/auth/client", () => ({ neon: { auth: { signOut: mocks.signOut } } }));
vi.mock("@/lib/auth/session", () => ({
  getAuthSession: mocks.getAuthSession,
  getOrgId: () => "own-org",
  refreshAuthTokenRejectedByApi: mocks.refreshAuthTokenRejectedByApi,
}));

vi.setConfig({ testTimeout: 30_000 });

const fetchMock = vi.fn();
const assign = vi.fn();
const originalLocation = window.location;

function impersonationSession(expiresInMs = 60_000): ImpersonationSession {
  return {
    token: "impersonation-token",
    allowsEdits: false,
    expiresAt: new Date(Date.now() + expiresInMs).toISOString(),
    user: { id: "user-1", name: "Shop owner", email: "owner@example.com", role: "user" },
    orgs: [
      { id: "org-a", name: "A shop", role: "member" },
      { id: "org-b", name: "B shop", role: "owner" },
    ],
  };
}

async function loadPage() {
  vi.resetModules();
  const impersonation = await import("@/lib/auth/impersonation");
  const client = await import("@/lib/api/client");
  return { ...impersonation, ...client };
}

async function loadImpersonatedPage() {
  const adminPage = await loadPage();
  adminPage.openAppAsImpersonatedUser(impersonationSession(), "org-b");
  assign.mockClear();
  return loadPage();
}

beforeEach(() => {
  mocks.getAuthSession.mockResolvedValue({ token: "own-token" });
  vi.stubGlobal("fetch", fetchMock);
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { ...originalLocation, href: "http://localhost/app/admin/users", assign },
  });
});

afterEach(() => {
  sessionStorage.clear();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
  Object.defineProperty(window, "location", { configurable: true, value: originalLocation });
});

it("opens Home in the organization the user was picked from", async () => {
  const adminPage = await loadPage();
  adminPage.openAppAsImpersonatedUser(impersonationSession(), "org-b");
  expect(assign).toHaveBeenCalledWith("/app/home");
  expect(adminPage.isImpersonating()).toBe(false);

  const page = await loadPage();
  expect(await page.getRequestAuth()).toEqual({ token: "impersonation-token", orgId: "org-b" });
});

it("keeps impersonating and never signs out after a 403", async () => {
  const page = await loadImpersonatedPage();
  fetchMock.mockResolvedValue(new Response(null, { status: 403 }));
  await expect(page.apiGet("/api/admin/organizations")).rejects.toThrow();
  await expect(page.handleForbidden(new Response(null, { status: 403 }))).rejects.toThrow();
  expect(page.isImpersonating()).toBe(true);
  expect(assign).not.toHaveBeenCalled();
  expect(mocks.signOut).not.toHaveBeenCalled();
});

it("keeps impersonating after a server error", async () => {
  const page = await loadImpersonatedPage();
  fetchMock.mockResolvedValue(new Response(null, { status: 500 }));
  await expect(page.apiGet("/api/overview")).rejects.toThrow();
  expect(assign).not.toHaveBeenCalled();
});

it("returns to the organizations page once with a notice when the session ended", async () => {
  const page = await loadImpersonatedPage();
  fetchMock.mockResolvedValue(new Response(null, { status: 401 }));
  await Promise.allSettled([page.apiGet("/api/overview"), page.apiGet("/api/collections")]);
  expect(assign).toHaveBeenCalledTimes(1);
  expect(assign).toHaveBeenCalledWith("/app/admin/users");
  expect(mocks.refreshAuthTokenRejectedByApi).not.toHaveBeenCalled();

  const adminPage = await loadPage();
  expect(adminPage.isImpersonating()).toBe(false);
  expect(adminPage.hasImpersonationEndedNotice()).toBe(true);
});

it("shows no notice when the person exits", async () => {
  const page = await loadImpersonatedPage();
  page.prepareToLeaveImpersonation();
  fetchMock.mockResolvedValue(new Response(null, { status: 401 }));
  await expect(page.apiGet("/api/overview")).rejects.toThrow();
  page.openAppAsSelf();
  expect(assign).toHaveBeenCalledTimes(1);
  expect(page.hasImpersonationEndedNotice()).toBe(false);
});

it("never starts a page with an expired session", async () => {
  const adminPage = await loadPage();
  adminPage.openAppAsImpersonatedUser(impersonationSession(-1), null);
  const page = await loadPage();
  expect(page.isImpersonating()).toBe(false);
  expect(page.hasImpersonationEndedNotice()).toBe(true);
});

it("explains a refused change and keeps the view-only session open", async () => {
  const page = await loadImpersonatedPage();
  fetchMock.mockResolvedValue(
    Response.json({ success: false, errorCode: "impersonation_view_only" }, { status: 409 }),
  );
  await expect(page.apiPut("/api/org-settings", {})).rejects.toThrow("common:impersonation.viewOnlyBlocked");
  expect(page.isImpersonating()).toBe(true);
  expect(assign).not.toHaveBeenCalled();
});
