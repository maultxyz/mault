import { ConditionMultipliersSetting } from "@/components/condition-multipliers-setting";
import { DEFAULT_CONDITION_MULTIPLIERS } from "@magic-vault/shared";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

describe("ConditionMultipliersSetting", () => {
  it("names the US grades on the TCGplayer scale", () => {
    render(<ConditionMultipliersSetting value={DEFAULT_CONDITION_MULTIPLIERS} onChange={vi.fn()} />);
    expect(screen.getByRole("spinbutton", { name: "condition.names.MP" })).toBeTruthy();
  });

  it("names the Cardmarket grades each row covers on the Cardmarket scale", () => {
    render(
      <ConditionMultipliersSetting
        value={DEFAULT_CONDITION_MULTIPLIERS}
        conditionScale="cardmarket"
        onChange={vi.fn()}
      />,
    );
    const names = screen.getAllByRole("spinbutton").map((input) => input.getAttribute("aria-label"));
    expect(names).toEqual([
      "condition.cardmarketNames.MT, condition.cardmarketNames.NM",
      "condition.cardmarketNames.EX",
      "condition.cardmarketNames.GD, condition.cardmarketNames.LP",
      "condition.cardmarketNames.PL",
      "condition.cardmarketNames.PO",
    ]);
  });
});
