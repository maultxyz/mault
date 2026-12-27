import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { EMPTY_ORG_EVENT_DETAILS, type OrgEvent } from "@magic-vault/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OrgEventsSettings } from "./org-events-settings";

const api = vi.hoisted(() => ({
  apiGet: vi.fn(),
  apiPost: vi.fn(),
  apiPut: vi.fn(),
  apiDelete: vi.fn(),
}));

vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...api,
}));
vi.mock("@/features/companies/api/use-organization", () => ({
  useOrg: () => ({ activeOrg: { id: "org" } }),
}));
vi.mock("react-i18next", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useTranslation: () => ({
    t: (key: string, values?: Record<string, unknown>) =>
      values ? `${key} ${Object.values(values).join(" ")}` : key,
    i18n: { language: "en" },
  }),
}));

const draft: OrgEvent = {
  guid: "draft",
  kind: "tournament",
  endsOn: null,
  details: EMPTY_ORG_EVENT_DETAILS,
  title: "Friday draft",
  description: "",
  location: "",
  url: null,
  startsOn: "2027-01-01",
  startTime: "18:30",
  endTime: null,
  timeZone: "UTC",
  repeats: "weekly",
  repeatsUntil: null,
};

function renderSettings(events: OrgEvent[], canEdit = true) {
  api.apiGet.mockImplementation((url: string) =>
    Promise.resolve({
      success: true,
      message: "",
      data: url.includes("games") ? [] : url.includes("org-events") ? events : { canEdit, profile: { isPublished: true } },
    }),
  );
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <OrgEventsSettings />
    </QueryClientProvider>,
  );
}

describe("OrgEventsSettings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ now: new Date("2027-01-10T12:00:00Z"), toFake: ["Date"] });
    vi.stubGlobal("matchMedia", (media: string) => ({
      matches: false,
      media,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
  });

  afterEach(() => vi.useRealTimers());

  it("refuses an event without a name, then saves it and lists it", async () => {
    renderSettings([]);
    api.apiPost.mockResolvedValue({ success: true, message: "", data: [draft] });
    fireEvent.click(await screen.findByRole("button", { name: /^events\.addOnDay Tuesday, January 5, 2027/ }));
    const title = await screen.findByLabelText("events.titleLabel");
    fireEvent.click(screen.getByRole("button", { name: "events.save" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(api.apiPost).not.toHaveBeenCalled();
    fireEvent.change(title, { target: { value: "Friday draft" } });
    fireEvent.change(screen.getByLabelText("events.startLabel"), { target: { value: "18:30" } });
    fireEvent.click(screen.getByRole("button", { name: "events.save" }));
    expect(await screen.findAllByRole("button", { name: /Friday draft/ })).toHaveLength(5);
    expect(api.apiPost).toHaveBeenCalledWith(
      "/api/org-events",
      expect.objectContaining({ title: "Friday draft", startsOn: "2027-01-05", startTime: "18:30", repeats: "none" }),
    );
  });

  it("opens an event with its saved values and updates it", async () => {
    renderSettings([draft]);
    api.apiPut.mockResolvedValue({ success: true, message: "", data: [{ ...draft, title: "Sealed" }] });
    fireEvent.click((await screen.findAllByRole("button", { name: /Friday draft/ }))[2]);
    const title = await screen.findByLabelText("events.titleLabel");
    expect((title as HTMLInputElement).value).toBe("Friday draft");
    expect(screen.getByLabelText("events.repeatsUntilLabel")).toBeTruthy();
    fireEvent.change(title, { target: { value: "Sealed" } });
    fireEvent.click(screen.getByRole("button", { name: "events.save" }));
    await waitFor(() =>
      expect(api.apiPut).toHaveBeenCalledWith("/api/org-events/draft", expect.objectContaining({ title: "Sealed" })),
    );
  });

  it("asks for a booth only at conventions and shows saved prizes for tournaments", async () => {
    renderSettings([
      { ...draft, details: { ...EMPTY_ORG_EVENT_DETAILS, prizes: "Booster box", maxPlayers: 32 } },
      { ...draft, guid: "show", title: "Card show", kind: "convention", repeats: "none", startsOn: "2027-01-20" },
    ]);
    fireEvent.click((await screen.findAllByRole("button", { name: /Friday draft/ }))[0]);
    expect(((await screen.findByLabelText("events.prizesLabel")) as HTMLTextAreaElement).value).toBe("Booster box");
    expect((screen.getByLabelText("events.maxPlayersLabel") as HTMLInputElement).value).toBe("32");
    expect(screen.queryByLabelText("events.boothLabel")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "events.cancel" }));
    fireEvent.click(screen.getByRole("button", { name: /Card show/, hidden: true }));
    expect(await screen.findByLabelText("events.boothLabel")).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: "events.activities.buying" })).toBeTruthy();
    expect(screen.queryByLabelText("events.prizesLabel")).toBeNull();
  });

  it("deletes an event from its dialog after a confirmation", async () => {
    renderSettings([draft]);
    api.apiDelete.mockResolvedValue({ success: true, message: "", data: [] });
    fireEvent.click((await screen.findAllByRole("button", { name: /Friday draft/ }))[0]);
    fireEvent.click(await screen.findByRole("button", { name: "events.delete" }));
    expect(await screen.findByText("events.deleteTitle")).toBeTruthy();
    expect(api.apiDelete).not.toHaveBeenCalled();
  });

  it("only lists events for members who can't change them", async () => {
    renderSettings([draft], false);
    expect(await screen.findAllByText("Friday draft")).toHaveLength(5);
    expect(screen.queryByRole("button", { name: /Friday draft|events\.add/ })).toBeNull();
  });
});
