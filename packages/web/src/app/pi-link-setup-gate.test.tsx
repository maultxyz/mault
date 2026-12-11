import { PiLinkSetupGate } from "@/app/pi-link-setup-gate";
import { setLinkedPiLocalSession } from "@/lib/linked-pi-local-session";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ piLinked: true }));

vi.mock("@/lib/server-version", () => ({
  loadServerVersion: () => Promise.resolve({ piLinked: mocks.piLinked }),
}));
vi.mock("@/app/routes/pi-link-setup", () => ({
  default: () => <p>setup page</p>,
}));

const CALIBRATION_CONTEXT = {
  orgId: "org-1",
  orgName: "Card Shop",
  hostName: "Workbench",
  deviceGuid: "device-1",
  billing: {},
};

const fetchMock = vi.fn();

function CurrentPath() {
  return <output aria-label="path">{useLocation().pathname}</output>;
}

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <CurrentPath />
      <Routes>
        <Route element={<PiLinkSetupGate />}>
          <Route path="/" element={<p>marketing home</p>} />
          <Route path="/app/calibrate/*" element={<p>calibrate page</p>} />
          <Route path="/app/home" element={<p>home page</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

function answerCalibrationContext(isAvailable: boolean) {
  fetchMock.mockResolvedValue(
    isAvailable
      ? new Response(JSON.stringify({ success: true, data: CALIBRATION_CONTEXT }))
      : new Response(JSON.stringify({ success: false }), { status: 404 }),
  );
}

beforeEach(() => {
  mocks.piLinked = true;
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  setLinkedPiLocalSession(null);
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

it("lets calibrate pages through when the linked Pi offers calibration", async () => {
  answerCalibrationContext(true);
  renderAt("/app/calibrate/connection");
  expect(await screen.findByText("calibrate page")).toBeInTheDocument();
  expect(fetchMock.mock.calls[0][0]).toContain("/api/pi-link/local/calibration");
});

it("sends calibrate pages to the setup page when calibration is unavailable", async () => {
  answerCalibrationContext(false);
  renderAt("/app/calibrate/connection");
  expect(await screen.findByText("setup page")).toBeInTheDocument();
  expect(screen.getByLabelText("path")).toHaveTextContent(/^\/$/);
  expect(screen.queryByText("calibrate page")).not.toBeInTheDocument();
});

it("keeps every other app page on the setup page", async () => {
  answerCalibrationContext(true);
  renderAt("/app/home");
  expect(await screen.findByText("setup page")).toBeInTheDocument();
  expect(screen.getByLabelText("path")).toHaveTextContent(/^\/$/);
  expect(fetchMock).not.toHaveBeenCalled();
});

it("renders the normal app when the Pi is not linked", async () => {
  mocks.piLinked = false;
  renderAt("/app/home");
  expect(await screen.findByText("home page")).toBeInTheDocument();
});
