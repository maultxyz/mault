import { fireEvent, render, screen, within } from "@testing-library/react";
import { EMPTY_ORG_EVENT_DETAILS, type OrgEvent } from "@magic-vault/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PublicEvents } from "./public-events";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, values?: Record<string, unknown>) =>
      values ? `${key} ${Object.values(values).join(" ")}` : key,
    i18n: { language: "en" },
  }),
}));

const event = (overrides: Partial<OrgEvent>): OrgEvent => ({
  guid: "weekly",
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
  ...overrides,
});

describe("PublicEvents", () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date("2027-01-10T12:00:00Z"), toFake: ["Date"] }));
  afterEach(() => vi.useRealTimers());

  it("lists the next events and narrows them to a picked day", () => {
    render(
      <PublicEvents
        events={[event({}), event({ guid: "one", title: "Sealed", startsOn: "2027-01-23", repeats: "none" })]}
      />,
    );
    expect(screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual([
      "Friday draft",
      "Friday draft",
      "Sealed",
    ]);
    fireEvent.click(screen.getByRole("button", { name: "public.eventsShowMore" }));
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(12);
    fireEvent.click(screen.getByRole("button", { name: "public.eventsShowFewer" }));
    const month = screen.getByRole("table");
    expect(within(month).getAllByRole("button")).toHaveLength(4);
    fireEvent.click(within(month).getByRole("button", { name: /January 23, 2027/ }));
    expect(screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual(["Sealed"]);
    fireEvent.click(screen.getByRole("button", { name: "public.eventsShowUpcoming" }));
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(3);
  });

  it("opens on the month of the first event and never goes back past today", () => {
    render(<PublicEvents events={[event({ startsOn: "2027-03-05", repeats: "none" })]} />);
    expect(screen.getByText("March 2027")).toBeTruthy();
    const back = screen.getByRole("button", { name: "public.previousMonth" });
    fireEvent.click(back);
    fireEvent.click(back);
    expect(screen.getByText("January 2027")).toBeTruthy();
    expect((back as HTMLButtonElement).disabled).toBe(true);
  });

  it("shows nothing once every event is over", () => {
    const { container } = render(<PublicEvents events={[event({ repeats: "none" })]} />);
    expect(container.innerHTML).toBe("");
  });
});
