import { BackgroundTasksTraySection } from "@/features/bulk-jobs/components/background-tasks-tray-section";
import type { BulkJob } from "@magic-vault/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";

const JOB: BulkJob = {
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

it("lists waiting, stopped and finished work and dismisses each on its own", async () => {
  const dismissNotice = vi.fn();
  const dismissFailedJob = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <BackgroundTasksTraySection
          onNavigate={vi.fn()}
          tasks={{
            jobs: [JOB, { ...JOB, guid: "job-2", processedCount: 500, hasFailed: true }],
            notices: [
              {
                job: { ...JOB, guid: "job-3", processedCount: 2000, changedCount: 12, undoRunId: "run-1" },
                finishedAt: "2026-12-23T10:00:00.000Z",
              },
            ],
            dismissNotice,
            dismissFailedJob,
          }}
        />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  expect(screen.getAllByRole("listitem")).toHaveLength(3);
  const dismissButtons = screen.getAllByRole("button", { name: /dismiss/i });
  expect(dismissButtons).toHaveLength(2);
  await userEvent.click(dismissButtons[0]);
  expect(dismissFailedJob).toHaveBeenCalledWith("job-2");
  await userEvent.click(dismissButtons[1]);
  expect(dismissNotice).toHaveBeenCalledWith("job-3");
});
