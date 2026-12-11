import { CompactValue } from "@/components/compact-value";
import { TooltipProvider } from "@/components/ui/tooltip";
import { setTooltipsEnabled } from "@/lib/tooltips-store";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

describe("CompactValue", () => {
  it("shows the full number in a tooltip on hover", async () => {
    render(
      <TooltipProvider>
        <CompactValue exact="1,500,000" compact="1.5M" />
      </TooltipProvider>,
    );
    const shortened = screen.getByText("1.5M");
    fireEvent.pointerEnter(shortened.parentElement!, { pointerType: "mouse" });
    fireEvent.mouseEnter(shortened.parentElement!);
    fireEvent.mouseMove(shortened.parentElement!);
    expect(await screen.findAllByText("1,500,000")).toHaveLength(2);
  });

  it("still shows the full number when tooltips are turned off", async () => {
    setTooltipsEnabled(false);
    render(
      <TooltipProvider>
        <CompactValue exact="2,500,000" compact="2.5M" />
      </TooltipProvider>,
    );
    const shortened = screen.getByText("2.5M");
    fireEvent.pointerEnter(shortened.parentElement!, { pointerType: "mouse" });
    fireEvent.mouseEnter(shortened.parentElement!);
    fireEvent.mouseMove(shortened.parentElement!);
    expect(await screen.findAllByText("2,500,000")).toHaveLength(2);
    setTooltipsEnabled(true);
  });

  it("renders a number that was not shortened as plain text", () => {
    render(<CompactValue exact="999" compact="999" />);
    expect(screen.getAllByText("999")).toHaveLength(1);
  });
});
