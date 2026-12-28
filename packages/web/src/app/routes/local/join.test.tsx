import type { AuthPageProps } from "@/lib/interfaces/auth-page";
import AuthJoinPage from "@/app/routes/local/join";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";

const localPost = vi.fn();
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@/components/auth-page", () => ({ AuthPage: ({ description, children }: AuthPageProps) => (
    <>
      <p>{description}</p>
      {children}
    </>
  ) }));
vi.mock("@/lib/auth", () => ({
  useAuthSession: () => ({ data: { user: { id: "user-1" } }, isPending: false }),
  savePendingInviteToken: vi.fn(),
}));
vi.mock("@/lib/auth/local-api", () => ({ localPost: (...args: unknown[]) => localPost(...args) }));

beforeEach(() => localPost.mockReset());

it("tries a refused invite once and again only when asked", async () => {
  localPost.mockResolvedValue({ success: false, message: "Expired" });
  render(
    <MemoryRouter initialEntries={["/auth/join?token=abc"]}>
      <AuthJoinPage />
    </MemoryRouter>,
  );
  expect(await screen.findByText("Expired")).toBeInTheDocument();
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(localPost).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "common:a11y.retry" }));
  await waitFor(() => expect(localPost).toHaveBeenCalledTimes(2));
});
