import { BackgroundTasksList } from "@/features/bulk-jobs/components/background-tasks-list";
import common from "@/locales/en/common.json";
import type { BulkJob } from "@magic-vault/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import i18next from "i18next";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";

const JOB = {
  guid: "running",
  kind: "reprice",
  action: null,
  subjectGuid: "subject-1",
  subjectName: "",
  targetGuid: null,
  targetName: null,
  processedCount: 500,
  totalCount: 2000,
  hasFailed: false,
  startedByUserId: "user-1",
  startedByName: "Sam",
  queuedAt: "2026-12-23T10:00:00.000Z",
} satisfies BulkJob;

const screenSize = vi.hoisted(() => ({ isMobile: false }));
const { getBulkJobs, getBulkJobNotices } = vi.hoisted(() => ({
  getBulkJobs: vi.fn(),
  getBulkJobNotices: vi.fn(),
}));

vi.mock("@/features/bulk-jobs/api/bulk-jobs", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getBulkJobs,
  getBulkJobNotices,
}));
vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({ useFeatureFlag: () => true }));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => screenSize.isMobile }));
vi.mock("@/lib/auth", () => ({ useAuthSession: () => ({ data: { user: { id: "user-1" } } }) }));

const i18n = i18next.createInstance();
void i18n.init({ lng: "en", resources: { en: { common } }, interpolation: { escapeValue: false } });

function renderList() {
  render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter>
          <BackgroundTasksList />
        </MemoryRouter>
      </QueryClientProvider>
    </I18nextProvider>,
  );
}

beforeEach(() => {
  screenSize.isMobile = false;
  getBulkJobNotices.mockResolvedValue([]);
});

it("lists every task in one table on wide screens", async () => {
  getBulkJobs.mockResolvedValue([
    JOB,
    { ...JOB, guid: "waiting", processedCount: 0, startedByUserId: "user-2" },
    { ...JOB, guid: "stopped", hasFailed: true },
  ]);
  getBulkJobNotices.mockResolvedValue([
    { job: { ...JOB, guid: "finished", changedCount: 12 }, finishedAt: "2026-12-23T11:00:00.000Z" },
  ]);
  renderList();
  expect(await screen.findByText("12 prices changed.")).toBeInTheDocument();
  const [, stopped, running, waiting, finished] = screen.getAllByRole("row");
  expect(within(running).queryByRole("button")).not.toBeInTheDocument();
  expect(within(running).getByRole("progressbar")).toBeInTheDocument();
  expect(within(running).getByText("You")).toBeInTheDocument();
  expect(within(waiting).getByText("1 task ahead")).toBeInTheDocument();
  expect(within(waiting).getByText("Sam")).toBeInTheDocument();
  await userEvent.click(within(stopped).getByRole("button", { name: /^Actions: / }));
  expect(await screen.findByRole("menuitem", { name: "Try again" })).toBeInTheDocument();
  await userEvent.keyboard("{Escape}");
  await userEvent.click(within(finished).getByRole("button", { name: /^Actions: / }));
  expect(await screen.findByRole("menuitem", { name: "Open" })).toBeInTheDocument();
  expect(screen.getByRole("menuitem", { name: "Dismiss" })).toBeInTheDocument();
});

it("groups tasks by status with their place in line and who started them on phones", async () => {
  screenSize.isMobile = true;
  getBulkJobs.mockResolvedValue([
    JOB,
    { ...JOB, guid: "stopped", hasFailed: true },
    { ...JOB, guid: "waiting", processedCount: 0, startedByUserId: "user-2" },
  ]);
  getBulkJobNotices.mockResolvedValue([
    { job: { ...JOB, guid: "finished", changedCount: 12 }, finishedAt: "2026-12-23T11:00:00.000Z" },
  ]);
  renderList();
  expect(await screen.findByRole("heading", { name: "Finished (1)" })).toBeInTheDocument();
  expect(screen.getAllByRole("heading").map((heading) => heading.textContent)).toEqual([
    "Stopped (1)",
    "Running (1)",
    "Waiting (1)",
    "Finished (1)",
  ]);
  const [stopped, running, waiting] = screen.getAllByRole("listitem");
  expect(within(stopped).getByRole("button", { name: /try again/i })).toBeInTheDocument();
  expect(within(running).getByText(/started by you/i)).toBeInTheDocument();
  expect(within(waiting).getByText(/1 task ahead · Started by Sam/)).toBeInTheDocument();
});

it("says when nothing is queued and when loading failed", async () => {
  getBulkJobs.mockResolvedValue([]);
  renderList();
  expect(await screen.findByText("Nothing in the queue")).toBeInTheDocument();
  getBulkJobs.mockRejectedValue(new Error("offline"));
  renderList();
  expect(await screen.findByText("Couldn't load background tasks.")).toBeInTheDocument();
});
