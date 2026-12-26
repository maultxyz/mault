import { PickWalkStopList } from "@/features/business/components/pick-walk-stop-list";
import type { PickWalkEntry } from "@magic-vault/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, expect, it, vi } from "vitest";

vi.mock("react-i18next", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useTranslation: () => ({
    t: (key: string, values?: { name?: string }) => (values?.name ? `${key} ${values.name}` : key),
  }),
}));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => false }));

const entries = ["Alpha", "Beta", "Gamma"].map(
  (name) =>
    ({ scanId: name, condition: "NM", isFoil: false, card: { name, image: "", set: "tst", collectorNumber: "1" }, orderGuid: "o", orderName: "Order", orderRef: null }) as unknown as PickWalkEntry,
);

function PickList() {
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const change = (scanId: string, isPicked: boolean) =>
    setPicked((current) => {
      const next = new Set(current);
      if (isPicked) next.add(scanId);
      else next.delete(scanId);
      return next;
    });
  return (
    <>
      <button type="button" onClick={() => change("Alpha", true)}>next up</button>
      <PickWalkStopList
        entries={entries}
        pickedScanIds={picked}
        canPick
        showOrderName={false}
        onToggle={change}
        onMissing={() => {}}
      />
    </>
  );
}

const row = (name: string) => screen.getByRole("button", { name: `orders.pickCopy ${name}` });

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

it("moves down with the arrow and picks the current card with Space", () => {
  render(<PickList />);
  fireEvent.keyDown(document.body, { key: "ArrowDown" });
  expect(row("Beta")).toHaveFocus();
  fireEvent.keyDown(document.body, { key: " " });
  expect(row("Beta")).toHaveAttribute("aria-pressed", "true");
  expect(row("Gamma")).toHaveFocus();
});

it("never unpicks a card that Next up just picked", () => {
  render(<PickList />);
  fireEvent.click(screen.getByText("next up"));
  fireEvent.keyDown(document.body, { key: " " });
  expect(row("Alpha")).toHaveAttribute("aria-pressed", "true");
  expect(row("Beta")).toHaveAttribute("aria-pressed", "true");
});

it("picks a focused row once and moves on when it is pressed with the keyboard", () => {
  render(<PickList />);
  row("Alpha").focus();
  fireEvent.click(row("Alpha"), { detail: 0 });
  expect(row("Alpha")).toHaveAttribute("aria-pressed", "true");
  expect(row("Beta")).toHaveAttribute("aria-pressed", "false");
  expect(row("Beta")).toHaveFocus();
});
