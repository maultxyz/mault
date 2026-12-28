import { AlertTrayTrigger } from "@/components/alert-tray-trigger";
import type { TrayNotification } from "@/lib/interfaces/alerts";
import { groupNotificationTrayEntries, type BulkJob } from "@magic-vault/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { IconBell } from "@tabler/icons-react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  jobs: [] as unknown[],
  notices: [] as unknown[],
  tradeOffers: [] as unknown[],
  trayAlerts: [] as unknown[],
  dismissNotice: vi.fn(),
  dismissFailedJob: vi.fn(),
  clear: vi.fn(),
}));

vi.mock("@/features/bulk-jobs/api/use-background-tasks", () => ({
  useBackgroundTasks: () => ({
    jobs: mocks.jobs,
    notices: mocks.notices,
    dismissNotice: mocks.dismissNotice,
    dismissFailedJob: mocks.dismissFailedJob,
  }),
}));
vi.mock("@/features/business/api/use-auto-reprice-alert", () => ({
  useAutoRepriceAlert: () => ({ alert: null, isMarkingSeen: false, markSeen: vi.fn() }),
}));
vi.mock("@/features/card-reservations/api/use-my-card-reservations", () => ({
  useMyCardReservationAlerts: () => [],
  useMyCardReservationActions: () => ({ markSeen: { mutate: vi.fn() } }),
}));
vi.mock("@/features/card-reservations/api/use-reservation-requests-to-pull", () => ({
  useReservationRequestsToPull: () => [],
}));
vi.mock("@/features/trade-offers/api/trade-offers", () => ({ usePendingTradeOffers: () => mocks.tradeOffers }));
vi.mock("@/features/trade-offers/api/use-outgoing-trade-offers", () => ({
  useDeclinedTradeOfferAlerts: () => [],
  useMarkTradeOfferDeclinesSeen: () => ({ mutate: vi.fn() }),
}));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({ useFeatureFlag: () => true }));
vi.mock("@/hooks/alerts/use-app-alerts", () => ({
  useAppAlertsContext: () => ({ trayAlerts: mocks.trayAlerts, clear: mocks.clear }),
}));

const JOB = {
  guid: "job-1",
  kind: "reprice",
  subjectGuid: "subject-1",
  subjectName: "",
  targetGuid: null,
  targetName: null,
  processedCount: 0,
  totalCount: 2000,
  hasFailed: false,
} as BulkJob;

async function openTray() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <AlertTrayTrigger trigger={(count) => <button type="button">{`bell ${count}`}</button>} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  await userEvent.click(screen.getByRole("button", { name: /^bell/ }));
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.jobs = [];
  mocks.notices = [];
  mocks.tradeOffers = [];
  mocks.trayAlerts = [];
});

it("groups stopped, running and finished work and dismisses each on its own", async () => {
  mocks.jobs = [JOB, { ...JOB, guid: "job-2", processedCount: 500, hasFailed: true }];
  mocks.notices = [
    { job: { ...JOB, guid: "job-3", processedCount: 2000, undoRunId: "run-1" }, finishedAt: "2026-12-23T10:00:00.000Z" },
  ];
  await openTray();
  const [attention, progress, updates] = screen.getAllByRole("region").map((region) => within(region));
  expect(attention.getAllByRole("listitem")).toHaveLength(1);
  expect(progress.getAllByRole("listitem")).toHaveLength(1);
  expect(progress.queryByRole("button")).toBeNull();
  await userEvent.click(attention.getByRole("button", { name: /dismiss/i }));
  expect(mocks.dismissFailedJob).toHaveBeenCalledWith("job-2");
  await userEvent.click(updates.getByRole("button", { name: /dismiss/i }));
  expect(mocks.dismissNotice).toHaveBeenCalledWith("job-3");
});

it("clears every update at once and leaves banners already seen out of the count", async () => {
  mocks.notices = [{ job: { ...JOB, guid: "job-3" }, finishedAt: "2026-12-23T10:00:00.000Z" }];
  mocks.trayAlerts = [
    { id: "announcement-1", severity: "info", icon: IconBell, message: "New release", isClearable: true },
    { id: "firmware", severity: "danger", icon: IconBell, message: "Firmware missing" },
  ];
  await openTray();
  expect(screen.getByRole("button", { name: "bell 1" })).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: /clearAll|clear all/i }));
  expect(mocks.dismissNotice).toHaveBeenCalledWith("job-3");
  expect(mocks.clear.mock.calls).toEqual([["announcement-1"]]);
});

it("closes after opening a notification", async () => {
  mocks.notices = [{ job: { ...JOB, guid: "job-3", undoRunId: "run-1" }, finishedAt: "2026-12-23T10:00:00.000Z" }];
  await openTray();
  await userEvent.click(screen.getByRole("link", { name: /seeAll|background tasks/i }));
  expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
});

it("puts the most urgent first, then the newest", () => {
  const entry = (id: string, severity: TrayNotification["severity"], needsAction: boolean, occurredAt: string | null) => ({
    id,
    severity,
    needsAction,
    occurredAt,
  });
  const groups = groupNotificationTrayEntries([
    entry("old offer", "info", true, "2026-12-01T00:00:00Z"),
    entry("new offer", "info", true, "2026-12-20T00:00:00Z"),
    entry("stopped", "danger", true, null),
    entry("old update", "info", false, "2026-12-02T00:00:00Z"),
    entry("new update", "warning", false, "2026-12-03T00:00:00Z"),
  ]);
  expect(groups.needsAction.map(({ id }) => id)).toEqual(["stopped", "new offer", "old offer"]);
  expect(groups.updates.map(({ id }) => id)).toEqual(["new update", "old update"]);
});
