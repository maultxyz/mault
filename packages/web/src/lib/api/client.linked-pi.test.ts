import { apiGet, getAuthHeaders, handleForbidden } from "@/lib/api/client";
import { setLinkedPiLocalSession } from "@/lib/linked-pi-local-session";
import type { PiLinkLocalCalibrationContext } from "@magic-vault/shared";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  setLocalToken: vi.fn(),
  getAuthSession: vi.fn(),
  refreshAuthTokenRejectedByApi: vi.fn(),
}));

vi.mock("@/lib/auth/client", () => ({ neon: { auth: { signOut: mocks.signOut } } }));
vi.mock("@/lib/auth/local-token", () => ({ setLocalToken: mocks.setLocalToken }));
vi.mock("@/lib/auth/session", () => ({
  getAuthSession: mocks.getAuthSession,
  getOrgId: () => "signed-in-org",
  refreshAuthTokenRejectedByApi: mocks.refreshAuthTokenRejectedByApi,
}));

const LINKED_PI_SESSION: PiLinkLocalCalibrationContext = {
  orgId: "org-1",
  orgName: "Card Shop",
  hostName: "Workbench",
  deviceGuid: "device-1",
  billing: {} as PiLinkLocalCalibrationContext["billing"],
};

const fetchMock = vi.fn();
const originalLocation = window.location;

beforeEach(() => {
  mocks.getAuthSession.mockResolvedValue({ token: "user-token" });
  vi.stubGlobal("fetch", fetchMock);
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { ...originalLocation, href: "http://pi.local/app/calibrate" },
  });
  setLinkedPiLocalSession(LINKED_PI_SESSION);
});

afterEach(() => {
  setLinkedPiLocalSession(null);
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  Object.defineProperty(window, "location", { configurable: true, value: originalLocation });
});

it("sends no bearer token and uses the linked organization", async () => {
  const headers = (await getAuthHeaders()) as Record<string, string>;
  expect(headers.Authorization).toBeUndefined();
  expect(headers["X-Org-Id"]).toBe("org-1");
  expect(mocks.getAuthSession).not.toHaveBeenCalled();
});

it("never signs out on a 403", async () => {
  await expect(handleForbidden(new Response(null, { status: 403 }))).rejects.toThrow();
  expect(mocks.signOut).not.toHaveBeenCalled();
  expect(mocks.setLocalToken).not.toHaveBeenCalled();
  expect(window.location.href).toBe("http://pi.local/app/calibrate");
});

it("never retries auth on a 401", async () => {
  fetchMock.mockResolvedValue(new Response(null, { status: 401 }));
  await expect(apiGet("/api/devices")).rejects.toThrow();
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(mocks.refreshAuthTokenRejectedByApi).not.toHaveBeenCalled();
  const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
});
