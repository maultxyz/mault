import { BackgroundTasksTopBarButton } from "@/features/bulk-jobs/components/background-tasks-top-bar-button";
import common from "@/locales/en/common.json";
import type { BulkJob } from "@magic-vault/shared";
import { render, screen } from "@testing-library/react";
import i18next from "i18next";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";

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
} satisfies BulkJob;

const { useBulkJobs } = vi.hoisted(() => ({ useBulkJobs: vi.fn() }));
vi.mock("@/features/bulk-jobs/api/use-bulk-jobs", () => ({ useBulkJobs }));

const i18n = i18next.createInstance();
void i18n.init({ lng: "en", resources: { en: { common } }, interpolation: { escapeValue: false } });

function renderedLink() {
  render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>
        <BackgroundTasksTopBarButton />
      </MemoryRouter>
    </I18nextProvider>,
  );
  return screen.getByRole("link");
}

it("opens background tasks when nothing is running", () => {
  useBulkJobs.mockReturnValue([]);
  const link = renderedLink();
  expect(link).toHaveAccessibleName("Background tasks");
  expect(link).toHaveAttribute("href", "/app/background-tasks");
});

it("names running and stopped tasks with their progress", () => {
  useBulkJobs.mockReturnValue([JOB, { ...JOB, guid: "stopped", hasFailed: true }]);
  expect(renderedLink()).toHaveAccessibleName("Background tasks, Running (1), 25%, Stopped (1)");
});
