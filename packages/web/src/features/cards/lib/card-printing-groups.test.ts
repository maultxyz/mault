import { groupPrintingsBySet } from "@/features/cards/lib/card-printing-groups";
import type { PlayingCard } from "@magic-vault/shared";
import { describe, expect, it } from "vitest";

const printing = (id: string, set: string, setName = ""): PlayingCard =>
  ({ id, set, setName }) as unknown as PlayingCard;

describe("groupPrintingsBySet", () => {
  it("puts the current printing's set first with the current printing at its top", () => {
    const groups = groupPrintingsBySet(
      [printing("a", "lea", "Alpha"), printing("b", "m10", "Magic 2010"), printing("c", "m10", "Magic 2010")],
      "c",
    );
    expect(groups.map((group) => group.setCode)).toEqual(["M10", "LEA"]);
    expect(groups[0].printings.map((card) => card.id)).toEqual(["c", "b"]);
    expect(groups[1].setName).toBe("Alpha");
  });

  it("keeps the source order and falls back to the set code for a missing set name", () => {
    const groups = groupPrintingsBySet(
      [printing("a", "pz1"), printing("b", "lea"), printing("c", "pz1")],
      "missing",
    );
    expect(groups.map((group) => [group.setName, group.printings.map((card) => card.id)])).toEqual([
      ["PZ1", ["a", "c"]],
      ["LEA", ["b"]],
    ]);
  });
});
