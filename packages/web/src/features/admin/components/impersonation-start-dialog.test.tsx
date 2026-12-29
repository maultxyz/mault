import { ImpersonationStartDialog } from "@/features/admin/components/impersonation-start-dialog";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ start: vi.fn() }));

vi.mock("@/hooks/use-impersonation", () => ({ useImpersonation: () => ({ start: mocks.start }) }));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => false }));
vi.mock("react-i18next", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-i18next")>()),
  useTranslation: () => ({ t: (key: string) => key }),
}));

const TEXT = "impersonationUsersManager.confirmDialog";

beforeEach(() => {
  render(
    <ImpersonationStartDialog
      target={{ id: "user-1", name: "Shop owner", email: "owner@example.com", role: "user", orgs: [] }}
      organizationId="org-1"
      onClose={() => undefined}
    />,
  );
});

afterEach(() => mocks.start.mockReset());

const confirm = () => fireEvent.click(screen.getByRole("button", { name: `${TEXT}.confirm` }));

it("starts view only without asking for a password", async () => {
  mocks.start.mockResolvedValue(null);
  expect(screen.queryByLabelText(`${TEXT}.passwordLabel`)).toBeNull();
  confirm();
  await waitFor(() =>
    expect(mocks.start).toHaveBeenCalledWith("user-1", "org-1", { allowsEdits: false }),
  );
});

it("asks for the staff member's password before editing", async () => {
  mocks.start.mockResolvedValue("invalidPassword");
  fireEvent.click(screen.getByRole("button", { name: `${TEXT}.canEdit` }));
  confirm();
  await screen.findByRole("alert");
  expect(mocks.start).not.toHaveBeenCalled();

  fireEvent.change(screen.getByLabelText(`${TEXT}.passwordLabel`), { target: { value: "wrong" } });
  confirm();
  expect(await screen.findByText(`${TEXT}.invalidPassword`)).toBeTruthy();
  expect(mocks.start).toHaveBeenCalledWith("user-1", "org-1", {
    allowsEdits: true,
    password: "wrong",
  });
  expect(screen.getByRole<HTMLButtonElement>("button", { name: `${TEXT}.confirm` }).disabled).toBe(false);
});
