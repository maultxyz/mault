import { BulkJobStatusItem } from "@/components/status-footer";
import { TooltipProvider } from "@/components/ui/tooltip";
import common from "@/locales/en/common.json";
import type { BulkJob } from "@magic-vault/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import i18next from "i18next";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";

const JOB = {
  guid: "waiting",
  kind: "reprice",
  action: null,
  subjectGuid: "subject-1",
  subjectName: "",
  targetGuid: null,
  targetName: null,
  processedCount: 0,
  totalCount: 2000,
  hasFailed: false,
} satisfies BulkJob;

const { useBulkJobs, useFeatureFlag } = vi.hoisted(() => ({ useBulkJobs: vi.fn(), useFeatureFlag: vi.fn() }));
vi.mock("@/features/bulk-jobs/api/use-bulk-jobs", () => ({ useBulkJobs }));
vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({ useFeatureFlag }));

const i18n = i18next.createInstance();
void i18n.init({ lng: "en", resources: { en: { common } }, interpolation: { escapeValue: false } });

function renderItem() {
  return render(
    <I18nextProvider i18n={i18n}>
      <TooltipProvider>
        <MemoryRouter>
          <Routes>
            <Route path="/" element={<BulkJobStatusItem />} />
            <Route path="/app/background-tasks" element={<p>Tasks page</p>} />
          </Routes>
        </MemoryRouter>
      </TooltipProvider>
    </I18nextProvider>,
  );
}

beforeEach(() => useFeatureFlag.mockReturnValue(true));

it("shows the running task with its progress and opens the queue", async () => {
  useBulkJobs.mockReturnValue([JOB, { ...JOB, guid: "running", processedCount: 500 }]);
  renderItem();
  expect(screen.getByText("Repricing 25% · 1 more")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: /500 of 2000 cards done/ }));
  expect(screen.getByText("Tasks page")).toBeInTheDocument();
});

it("says when a task is only waiting", () => {
  useBulkJobs.mockReturnValue([JOB]);
  renderItem();
  expect(screen.getByText("Waiting")).toBeInTheDocument();
});

it("stays in the footer and opens the queue when no task is going", async () => {
  useBulkJobs.mockReturnValue([]);
  renderItem();
  await userEvent.click(screen.getByRole("button", { name: /No background tasks are running/ }));
  expect(screen.getByText("Tasks page")).toBeInTheDocument();
});

it("shows nothing when idle without the background tasks page", () => {
  useFeatureFlag.mockReturnValue(false);
  useBulkJobs.mockReturnValue([{ ...JOB, hasFailed: true }]);
  renderItem();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});
