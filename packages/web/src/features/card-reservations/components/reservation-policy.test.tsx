import { ReservationPolicy } from "@/features/card-reservations/components/reservation-policy";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

test("a short policy shows in full without a button", () => {
  render(<ReservationPolicy policy="Pay at pickup." />);
  expect(screen.getByRole("region", { name: "reservations.policyTitle" }).textContent).toContain("Pay at pickup.");
  expect(screen.queryByRole("button")).toBeNull();
});

test("a long policy opens and closes", () => {
  render(<ReservationPolicy policy={"Pay at pickup.\n".repeat(12)} />);
  const button = screen.getByRole("button", { name: "reservations.policyShowAll" });
  expect(button.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(button);
  expect(screen.getByRole("button", { name: "reservations.policyShowLess" }).getAttribute("aria-expanded")).toBe("true");
});
