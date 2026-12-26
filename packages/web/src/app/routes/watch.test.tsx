import WatchPage from "@/app/routes/watch";
import { act, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  verify: vi.fn(),
  session: { status: "connected" },
  refresh: () => {},
}));
vi.mock("react-i18next", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("@/features/collections/api/monitor-links", () => ({ verifyMonitorLink: mocks.verify }));
vi.mock("@/features/share-links/api/public-share-link-credentials", () => ({
  usePublicShareLinkCredentials: () => ({ status: "ready", subjectGuid: "c-1", token: "t-1", retry: vi.fn() }),
}));
vi.mock("@/features/scanner/api/use-shared-session-monitor", async () => {
  const { useReducer } = await import("react");
  return {
    useSharedSessionMonitor: () => {
      const [, refresh] = useReducer((count: number) => count + 1, 0);
      mocks.refresh = refresh;
      return mocks.session;
    },
  };
});
vi.mock("@/features/public-cards/components/watch-card-browser", () => ({
  WatchCardBrowser: () => <p>cards</p>,
}));
vi.mock("@/features/public-cards/components/watch-display", () => ({ WatchDisplay: () => null }));
vi.mock("@/features/public-cards/components/share-link-status-screen", () => ({
  ShareLinkStatusScreen: ({ status }: { status: string }) => <p>{status}</p>,
}));

const dropStream = () =>
  act(async () => {
    mocks.session = { status: "error" };
    mocks.refresh();
  });

beforeEach(() => {
  mocks.session = { status: "connected" };
  mocks.verify.mockReset();
  mocks.verify.mockResolvedValueOnce({ success: true, data: { collectionGuid: "c-1" } });
});

async function renderWatchPage() {
  render(
    <MemoryRouter initialEntries={["/watch/c-1"]}>
      <Routes>
        <Route path="/watch/:collectionGuid" element={<WatchPage />} />
      </Routes>
    </MemoryRouter>,
  );
  expect(await screen.findByText("cards")).toBeInTheDocument();
}

it("keeps the page open when the connection drops", async () => {
  await renderWatchPage();
  mocks.verify.mockRejectedValue(new Error("offline"));
  await dropStream();
  expect(mocks.verify).toHaveBeenCalledTimes(2);
  expect(screen.getByText("cards")).toBeInTheDocument();
});

it("closes the page when the link was revoked", async () => {
  await renderWatchPage();
  mocks.verify.mockResolvedValue({ success: false });
  await dropStream();
  expect(screen.getByText("invalid")).toBeInTheDocument();
});
