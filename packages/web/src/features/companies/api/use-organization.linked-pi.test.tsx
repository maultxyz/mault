import { useOrg } from "@/features/companies/api/use-organization";
import { setLinkedPiLocalSession } from "@/lib/linked-pi-local-session";
import type { PiLinkLocalCalibrationContext } from "@magic-vault/shared";
import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

const SIGNED_IN_ORG = { orgs: [], activeOrg: null, isLoading: true, setActiveOrg: vi.fn() };

vi.mock("./use-organization.local", () => ({ useOrgLocal: () => SIGNED_IN_ORG }));
vi.mock("./use-organization.neon", () => ({ useOrgNeon: () => SIGNED_IN_ORG }));

afterEach(() => setLinkedPiLocalSession(null));

it("uses the linked Pi's organization during a local calibration session", () => {
  const { result } = renderHook(() => useOrg());
  expect(result.current).toBe(SIGNED_IN_ORG);
  act(() =>
    setLinkedPiLocalSession({
      orgId: "org-1",
      orgName: "Card Shop",
      hostName: "Workbench",
      deviceGuid: null,
      billing: {} as PiLinkLocalCalibrationContext["billing"],
    }),
  );
  expect(result.current.activeOrg).toEqual({ id: "org-1", name: "Card Shop", role: "member" });
  expect(result.current.orgs).toHaveLength(1);
  expect(result.current.isLoading).toBe(false);
});
