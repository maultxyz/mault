import { SandboxCreateDialog } from "@/features/admin/components/sandbox-create-dialog";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn(), close: vi.fn(), success: vi.fn() }));

vi.mock("@/lib/api/admin", () => ({ createSandboxOrganization: mocks.create }));
vi.mock("@/features/companies/api/use-organization", () => ({ useOrg: () => ({ setActiveOrg: vi.fn() }) }));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@/lib/toast", () => ({ toast: { success: mocks.success, error: vi.fn() } }));
vi.mock("react-i18next", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-i18next")>()),
  useTranslation: () => ({ t: (key: string) => key }),
}));

const PASSWORD_TEXT = "impersonationUsersManager.confirmDialog";

beforeEach(() => {
  vi.clearAllMocks();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SandboxCreateDialog
        organization={{ id: "org-1", name: "Card Shop", memberCount: 3 }}
        onClose={mocks.close}
      />
    </QueryClientProvider>,
  );
});

const confirm = () =>
  fireEvent.click(screen.getByRole("button", { name: "organizations.sandbox.createConfirm" }));
const typePassword = (value: string) =>
  fireEvent.change(screen.getByLabelText(`${PASSWORD_TEXT}.passwordLabel`), { target: { value } });

it("never duplicates without the admin's correct password", async () => {
  confirm();
  await screen.findByRole("alert");
  expect(mocks.create).not.toHaveBeenCalled();

  mocks.create.mockResolvedValue({ success: false, errorCode: "invalidPassword" });
  typePassword("wrong");
  confirm();
  expect(await screen.findByText(`${PASSWORD_TEXT}.invalidPassword`)).toBeTruthy();
  expect(mocks.close).not.toHaveBeenCalled();
});

it("duplicates once the password is confirmed", async () => {
  mocks.create.mockResolvedValue({ success: true, data: { id: "org-2", name: "Sandbox: Card Shop" } });
  typePassword("right");
  confirm();
  await waitFor(() => expect(mocks.close).toHaveBeenCalled());
  expect(mocks.create).toHaveBeenCalledWith("org-1", "right");
  expect(mocks.success).toHaveBeenCalled();
});
